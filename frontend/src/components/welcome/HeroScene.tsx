import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { useThemeTokens } from "../../lib/themeTokens";

/**
 * The entry page's 3D package (DESIGN.md §4.5). Loaded on its own, behind a
 * dynamic import, so three.js is paid for by `/welcome` and by nothing else.
 *
 * The scene is a puppet: `stage` is written by the page's scroll trigger and
 * read here every frame, so scrolling never re-renders React. Its value runs
 * 0 → 5 through the story — 0 is the hero, and each whole step is one panel:
 *
 *   0–1  photo cards fly in and land on the faces while a scan sweeps the box
 *   1–2  shipped: the box turns and lifts, cards and all
 *   2–3  received: a second scan
 *   3–4  verdict: the ring goes green, then red with the flaps open, then amber
 *   4–5  manager review: flaps shut, the ring settles on the brand color
 */

const TOKENS = ["surface", "thumb-bg", "brand", "blue", "green", "red", "amber", "text"] as const;
type Palette = Record<(typeof TOKENS)[number], string>;

const W = 1.8;
const H = 1.3;
const D = 1.3;
const BAR = 0.04;

export interface HeroSceneProps {
  /** 0–5, the story position. A ref, not a prop value: it changes every scroll frame. */
  stage: RefObject<number>;
}

export default function HeroScene({ stage }: HeroSceneProps) {
  const host = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  const palette = useThemeTokens(TOKENS);

  // A canvas scrolled out of view still renders sixty frames a second unless
  // told otherwise. "never" stops the loop outright; it resumes on return.
  useEffect(() => {
    const element = host.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={host} className="welcome-canvas">
      <Canvas
        frameloop={onScreen ? "always" : "never"}
        // Past 1.5 the extra pixels are invisible on a moving object and cost
        // the most on exactly the high-density laptops and phones that have them.
        dpr={[1, 1.5]}
        camera={{ position: [0, 0.9, 6.4], fov: 34 }}
        gl={{ antialias: true, alpha: true, powerPreference: "default" }}
        // No filmic tone mapping: it greys every color on the way out, and the
        // point of reading the palette from the tokens is to land on them.
        flat
      >
        <ambientLight intensity={2.2} />
        <directionalLight position={[3, 5, 4]} intensity={2.4} />
        <directionalLight position={[-4, 1, -3]} intensity={1.2} color={palette.blue} />
        <FitCamera />
        <PackageRig stage={stage} palette={palette} />
      </Canvas>
    </div>
  );
}

/** How much of the scene has to stay in frame side to side: the box plus the
 *  cards' orbit. A tall, narrow canvas (a phone, a half-width column) would
 *  otherwise crop the orbit, so the camera backs off until it fits. */
const FRAME_WIDTH = 5;

function FitCamera() {
  // The store's getter rather than the camera itself: the camera is three's
  // object to mutate, and reading it at effect time keeps React out of that.
  const get = useThree((state) => state.get);
  const aspect = useThree((state) => state.size.width / Math.max(1, state.size.height));
  useEffect(() => {
    const camera = get().camera as THREE.PerspectiveCamera;
    const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
    const distance = FRAME_WIDTH / (2 * Math.tan(halfFov) * aspect);
    camera.position.z = Math.min(14, Math.max(7.2, distance));
    camera.lookAt(0, 0, 0);
  }, [get, aspect]);
  return null;
}

/** Where the pointer is, -1…1 on both axes, across the whole window: the box
 *  reacts to the page, not only to a cursor that happens to be over the canvas. */
function usePointer() {
  const pointer = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);
  return pointer;
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
/** 0 → 1 → 0 across a unit interval, for something that comes and goes. */
const bump = (t: number) => Math.sin(Math.PI * clamp01(t));

/** Where each photo card lands, one per side face. The front and back cards sit
 *  off-centre so the logo mark's cross on those faces stays visible. */
const LANDINGS: { position: [number, number, number]; rotation: [number, number, number] }[] = [
  { position: [0.46, -0.24, D / 2 + 0.012], rotation: [0, 0, -0.05] },
  { position: [W / 2 + 0.012, -0.05, 0], rotation: [0, Math.PI / 2, 0.04] },
  { position: [-0.46, -0.24, -D / 2 - 0.012], rotation: [0, Math.PI, 0.05] },
  { position: [-W / 2 - 0.012, -0.05, 0], rotation: [0, -Math.PI / 2, -0.04] },
];

/** Where the cards float before they land: a loose ring around the box. */
const ORBIT = LANDINGS.map((_, index) => {
  const angle = (index / LANDINGS.length) * Math.PI * 2 + Math.PI / 4;
  return {
    position: [Math.cos(angle) * 1.95, 0.35 + Math.sin(index * 2.1) * 0.4, Math.sin(angle) * 1.95] as const,
    rotation: [0.15, Math.PI / 2 - angle, (index % 2 ? 1 : -1) * 0.18] as const,
  };
});

function PackageRig({ stage, palette }: { stage: RefObject<number>; palette: Palette }) {
  const pointer = usePointer();
  const tilt = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const flapFront = useRef<THREE.Group>(null);
  const flapBack = useRef<THREE.Group>(null);
  const scan = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const cards = useRef<(THREE.Group | null)[]>([]);
  const shown = useRef(0);

  // The box is the logo mark's: a card-colored body washed with the brand
  // blue, which reads as a pale carton in light mode and as a lit shape rather
  // than a hole in the page in dark mode.
  const box = useMemo(() => new THREE.Color(palette.surface).lerp(new THREE.Color(palette.blue), 0.16), [palette]);
  const inside = useMemo(() => box.clone().multiplyScalar(0.35), [box]);
  const colors = useMemo(
    () => ({
      green: new THREE.Color(palette.green),
      red: new THREE.Color(palette.red),
      amber: new THREE.Color(palette.amber),
      brand: new THREE.Color(palette.brand),
      blue: new THREE.Color(palette.blue),
    }),
    [palette]
  );
  const ringColor = useMemo(() => new THREE.Color(), []);
  const floor = useMemo(() => floorTexture(palette.text), [palette.text]);
  const photo = useMemo(() => photoTexture(palette), [palette]);
  useEffect(() => () => floor.dispose(), [floor]);
  useEffect(() => () => photo.dispose(), [photo]);

  useFrame((state, delta) => {
    // Eased toward the scroll position rather than snapped to it, so a flick
    // of the wheel reads as motion instead of a jump cut.
    const target = stage.current ?? 0;
    shown.current += (target - shown.current) * (1 - Math.exp(-delta * 5));
    const s = shown.current;
    const time = state.clock.elapsedTime;

    if (tilt.current) {
      tilt.current.rotation.x += (pointer.current.y * 0.18 - tilt.current.rotation.x) * 0.06;
      tilt.current.rotation.z += (pointer.current.x * -0.08 - tilt.current.rotation.z) * 0.06;
    }

    const ship = clamp01(s - 1);
    if (spin.current) {
      spin.current.rotation.y += delta * 0.32 + pointer.current.x * delta * 0.25;
      spin.current.position.y = Math.sin(time * 1.1) * 0.05 + bump(ship) * 0.35;
      spin.current.rotation.z = bump(ship) * 0.08;
    }

    // Cards: orbit → landed over the first step, gently bobbing while loose.
    const land = easeOut(clamp01(s / 0.85));
    cards.current.forEach((card, index) => {
      if (!card) return;
      const from = ORBIT[index];
      const to = LANDINGS[index];
      const bob = (1 - land) * Math.sin(time * 1.3 + index * 1.7) * 0.08;
      card.position.set(
        THREE.MathUtils.lerp(from.position[0], to.position[0], land),
        THREE.MathUtils.lerp(from.position[1], to.position[1], land) + bob,
        THREE.MathUtils.lerp(from.position[2], to.position[2], land)
      );
      card.rotation.set(
        THREE.MathUtils.lerp(from.rotation[0], to.rotation[0], land),
        THREE.MathUtils.lerp(from.rotation[1], to.rotation[1], land),
        THREE.MathUtils.lerp(from.rotation[2], to.rotation[2], land)
      );
      card.scale.setScalar(THREE.MathUtils.lerp(0.82, 1, land));
    });

    // Scan: on its own clock in the hero, then pinned to the two photo steps.
    let sweep: number | null = null;
    if (s < 0.15) sweep = (time % 4.5) / 2.2;
    else if (s < 1) sweep = (s - 0.15) / 0.85;
    else if (s > 2 && s < 3) sweep = s - 2;
    if (scan.current) {
      const active = sweep !== null && sweep <= 1;
      scan.current.visible = active;
      if (active) scan.current.position.y = H / 2 + 0.05 - (H + 0.1) * (sweep as number);
    }

    // Verdict: the box comes open for "opened", sits ajar for "inconclusive".
    const verdict = s - 3;
    let open = 0;
    if (verdict > 0.33 && verdict < 0.67) open = bump((verdict - 0.33) / 0.34) * 1.15;
    else if (verdict >= 0.67 && verdict < 1) open = bump((verdict - 0.67) / 0.33) * 0.3;
    if (flapFront.current) flapFront.current.rotation.x = open;
    if (flapBack.current) flapBack.current.rotation.x = -open;

    if (ring.current) {
      if (verdict < 0) ringColor.copy(colors.blue);
      else if (verdict < 0.33) ringColor.copy(colors.green);
      else if (verdict < 0.67) ringColor.copy(colors.red);
      else if (verdict < 1) ringColor.copy(colors.amber);
      else ringColor.copy(colors.brand);
      const material = ring.current.material as THREE.MeshBasicMaterial;
      material.color.lerp(ringColor, 0.08);
      material.opacity = verdict >= 0 ? 0.85 : 0.35;
    }
  });

  return (
    <group ref={tilt} position={[0, -0.15, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -H / 2 - 0.42, 0]}>
        <planeGeometry args={[4.2, 4.2]} />
        <meshBasicMaterial map={floor} transparent depthWrite={false} />
      </mesh>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, -H / 2 - 0.4, 0]}>
        <ringGeometry args={[1.55, 1.62, 96]} />
        <meshBasicMaterial color={palette.blue} transparent opacity={0.35} depthWrite={false} />
      </mesh>

      <group ref={spin}>
        <mesh>
          <boxGeometry args={[W, H, D]} />
          <meshStandardMaterial color={box} roughness={0.62} metalness={0.02} />
        </mesh>
        <Edges color={palette.brand} />
        <LogoCross color={palette.brand} z={D / 2 + 0.004} />
        <LogoCross color={palette.brand} z={-D / 2 - 0.004} flip />

        {/* Inside the box: only visible once a flap lifts. */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, H / 2 + 0.001, 0]}>
          <planeGeometry args={[W - BAR * 2, D - BAR * 2]} />
          <meshBasicMaterial color={inside} />
        </mesh>
        <Flap ref={flapFront} side={1} color={box} tape={palette.blue} />
        <Flap ref={flapBack} side={-1} color={box} tape={palette.blue} />

        {LANDINGS.map((_, index) => (
          <group
            key={index}
            ref={(node) => {
              cards.current[index] = node;
            }}
          >
            <mesh>
              <planeGeometry args={[0.62, 0.62]} />
              <meshStandardMaterial color={palette["thumb-bg"]} roughness={0.4} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0, 0.003]}>
              <planeGeometry args={[0.54, 0.54]} />
              <meshBasicMaterial map={photo} toneMapped={false} />
            </mesh>
          </group>
        ))}

        <group ref={scan} visible={false}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[W + 0.5, D + 0.5]} />
            <meshBasicMaterial
              color={palette.blue}
              transparent
              opacity={0.22}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <ScanOutline color={palette.blue} />
        </group>
      </group>
    </group>
  );
}

/** The box's twelve edges as solid bars rather than GL lines, which are one
 *  pixel wide on every platform — the logo's box is drawn with a thick stroke. */
function Edges({ color }: { color: string }) {
  const bars = useMemo(() => {
    const list: { position: [number, number, number]; size: [number, number, number] }[] = [];
    for (const y of [-H / 2, H / 2]) {
      for (const z of [-D / 2, D / 2]) list.push({ position: [0, y, z], size: [W + BAR, BAR, BAR] });
      for (const x of [-W / 2, W / 2]) list.push({ position: [x, y, 0], size: [BAR, BAR, D + BAR] });
    }
    for (const x of [-W / 2, W / 2]) {
      for (const z of [-D / 2, D / 2]) list.push({ position: [x, 0, z], size: [BAR, H + BAR, BAR] });
    }
    return list;
  }, []);

  return (
    <>
      {bars.map((bar, index) => (
        <mesh key={index} position={bar.position}>
          <boxGeometry args={bar.size} />
          <meshStandardMaterial color={color} roughness={0.5} />
        </mesh>
      ))}
    </>
  );
}

/** The two strokes from the logo mark's box (`components/Logo.tsx`): a line
 *  across the upper third and one down the middle beneath it. */
function LogoCross({ color, z, flip = false }: { color: string; z: number; flip?: boolean }) {
  const seam = H / 2 - H * 0.38;
  const drop = seam + H / 2;
  return (
    <group position={[0, 0, z]} rotation={[0, flip ? Math.PI : 0, 0]}>
      <mesh position={[0, seam, 0]}>
        <boxGeometry args={[W, BAR * 0.8, 0.006]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, seam - drop / 2, 0]}>
        <boxGeometry args={[BAR * 0.8, drop, 0.006]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}

/** One half of the lid, hinged on its outer edge, carrying half the tape. */
function Flap({
  ref,
  side,
  color,
  tape,
}: {
  ref: RefObject<THREE.Group | null>;
  side: 1 | -1;
  color: THREE.Color;
  tape: string;
}) {
  const half = D / 2;
  return (
    <group ref={ref} position={[0, H / 2 + 0.012, (side * D) / 2]}>
      <mesh position={[0, 0, (-side * half) / 2]}>
        <boxGeometry args={[W - 0.01, 0.02, half - 0.006]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.013, -side * (half - 0.06)]}>
        <boxGeometry args={[W * 0.86, 0.006, 0.12]} />
        <meshStandardMaterial color={tape} transparent opacity={0.7} roughness={0.3} />
      </mesh>
    </group>
  );
}

function ScanOutline({ color }: { color: string }) {
  const geometry = useMemo(
    () => new THREE.EdgesGeometry(new THREE.PlaneGeometry(W + 0.5, D + 0.5)),
    []
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <lineSegments geometry={geometry} rotation={[-Math.PI / 2, 0, 0]}>
      <lineBasicMaterial color={color} />
    </lineSegments>
  );
}

/** A soft contact shadow under the box: a radial fade drawn once on a canvas. */
function floorTexture(color: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const context = canvas.getContext("2d");
  if (context) {
    const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, hexWithAlpha(color, 0.28));
    gradient.addColorStop(0.45, hexWithAlpha(color, 0.1));
    gradient.addColorStop(1, hexWithAlpha(color, 0));
    context.fillStyle = gradient;
    context.fillRect(0, 0, 256, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** The "photo" on each card: a viewfinder around a small box, the same picture
 *  the still fallback draws, so the two versions of the page tell one story. */
function photoTexture(palette: Palette): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = palette["thumb-bg"];
    context.fillRect(0, 0, size, size);
    context.fillStyle = hexWithAlpha(palette.blue, 0.16);
    context.fillRect(0, 0, size, size);

    context.strokeStyle = palette.brand;
    context.lineWidth = 9;
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(70, 150);
    context.lineTo(128, 122);
    context.lineTo(186, 150);
    context.lineTo(128, 178);
    context.closePath();
    context.moveTo(70, 150);
    context.lineTo(70, 104);
    context.lineTo(128, 76);
    context.lineTo(186, 104);
    context.lineTo(186, 150);
    context.stroke();

    context.strokeStyle = palette.blue;
    context.lineWidth = 7;
    const inset = 26;
    const arm = 34;
    context.beginPath();
    for (const [x, y, dx, dy] of [
      [inset, inset, 1, 1],
      [size - inset, inset, -1, 1],
      [size - inset, size - inset, -1, -1],
      [inset, size - inset, 1, -1],
    ]) {
      context.moveTo(x, y + dy * arm);
      context.lineTo(x, y);
      context.lineTo(x + dx * arm, y);
    }
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function hexWithAlpha(hex: string, alpha: number): string {
  const value = /^#[0-9a-f]{6}$/i.test(hex) ? hex : "#000000";
  const channel = (offset: number) => parseInt(value.slice(offset, offset + 2), 16);
  return `rgba(${channel(1)}, ${channel(3)}, ${channel(5)}, ${alpha})`;
}
