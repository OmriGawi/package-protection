import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { useThemeTokens } from "../../lib/themeTokens";

/**
 * The entry page's 3D package (DESIGN.md §4.5): a kraft carton sealed with the
 * brand's blue tamper tape, a shipping label on its face, and an ink stamp for
 * the verdict. Loaded on its own, behind a dynamic import, so three.js is paid
 * for by `/welcome` and by nothing else.
 *
 * The scene is a puppet: `stage` is written by the page's scroll listener and
 * read here every frame, so scrolling never re-renders React. It runs 0 → 5
 * through the story; 0 is the hero, and each whole step is one panel:
 *
 *   hero  the box at rest, turning a little; the "תקינה" stamp lands on load
 *   0–1   four photo prints appear above it, each with a camera flash
 *   1–2   shipped: the prints drop away, the box lifts and makes a full turn
 *   2–3   received: four new prints, four more flashes
 *   3–4   verdict: three stamps in turn; the flaps tear open for "נפתחה" and
 *         sit ajar for "דורש בדיקה"
 *   4–5   manager review: flaps shut, a blue "נבדק ידנית" stamp
 */

const TOKENS = [
  "kraft",
  "kraft-shade",
  "kraft-deep",
  "tape",
  "label-paper",
  "label-ink",
  "ink-green",
  "ink-red",
  "ink-amber",
  "ink-blue",
  "font-display",
  "font-text",
] as const;
type Palette = Record<(typeof TOKENS)[number], string>;

const W = 1.8;
const H = 1.2;
const D = 1.3;
/** The tape's width across the seam. */
const TAPE = 0.24;
const FLAP = 0.016;

type StampKind = "intact" | "opened" | "inconclusive" | "manual";

export interface HeroSceneProps {
  /** 0–5, the story position. A ref, not a prop value: it changes every scroll frame. */
  stage: RefObject<number>;
}

export default function HeroScene({ stage }: HeroSceneProps) {
  const host = useRef<HTMLDivElement>(null);
  const [onScreen, setOnScreen] = useState(true);
  const palette = useThemeTokens(TOKENS);
  const fontsReady = useFontsReady(palette);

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
        camera={{ position: [0, 1.7, 8], fov: 30 }}
        gl={{ antialias: true, alpha: true, powerPreference: "default" }}
        onCreated={({ gl }) => {
          // Neutral rather than filmic: it keeps kraft brown and tape blue
          // close to their tokens instead of pushing them toward orange and teal.
          gl.toneMapping = THREE.NeutralToneMapping;
          gl.toneMappingExposure = 1.05;
        }}
      >
        <Studio />
        <CameraRig stage={stage} />
        <PackageRig stage={stage} palette={palette} fontsReady={fontsReady} />
      </Canvas>
    </div>
  );
}

/** The text on the label, tape and stamps is painted onto canvases, which use
 *  whatever font is loaded at that moment. Waiting for the page's own faces
 *  means the label is set in the same type as the headline beside it. */
function useFontsReady(palette: Palette): boolean {
  const [ready, setReady] = useState(false);
  const display = palette["font-display"];
  const text = palette["font-text"];
  useEffect(() => {
    let live = true;
    const fonts = document.fonts;
    const loads = fonts
      ? [fonts.load(`500 40px ${display}`, "א"), fonts.load(`900 40px ${display}`, "א"), fonts.load(`600 40px ${text}`, "א")]
      : [];
    Promise.all(loads)
      .catch(() => undefined)
      .finally(() => {
        if (live) setReady(true);
      });
    return () => {
      live = false;
    };
  }, [display, text]);
  return ready;
}

/** Soft studio reflections from three's built-in room, so the tape's gloss
 *  and the label's paper catch light the way objects on a desk do. */
function Studio() {
  const get = useThree((state) => state.get);
  useEffect(() => {
    const { gl, scene } = get();
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const target = pmrem.fromScene(room, 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.4;
    return () => {
      scene.environment = null;
      target.dispose();
      room.dispose();
      pmrem.dispose();
    };
  }, [get]);
  return null;
}

/** How much of the scene has to stay in frame side to side once the prints
 *  are out: the box plus the row above it. A tall, narrow canvas (a phone, a
 *  half-width column) would otherwise crop the row, so the camera backs off
 *  until it fits. */
const FRAME_WIDTH = 4.1;

/**
 * Frames the scene. In the hero the box is alone, so the camera comes in close
 * and centres it; as the first prints appear it eases back to make room for
 * the row above. One continuous move rather than a cut, driven by the same
 * stage as everything else.
 */
function CameraRig({ stage }: { stage: RefObject<number> }) {
  const aspect = useThree((state) => state.size.width / Math.max(1, state.size.height));
  const fit = useMemo(() => {
    const halfFov = THREE.MathUtils.degToRad(30 / 2);
    return Math.min(15, Math.max(7.2, FRAME_WIDTH / (2 * Math.tan(halfFov) * aspect)));
  }, [aspect]);
  const pulled = useRef(0);

  useFrame((state, delta) => {
    const target = clamp01(((stage.current ?? 0) - 0.02) / 0.12);
    pulled.current += (target - pulled.current) * (1 - Math.exp(-delta * 3));
    const away = inOutCubic(pulled.current);
    const distance = fit * THREE.MathUtils.lerp(0.74, 1, away);
    state.camera.position.set(0, distance * 0.2, distance);
    state.camera.lookAt(0, THREE.MathUtils.lerp(-0.02, 0.34, away), 0);
  });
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
const outQuart = (t: number) => 1 - (1 - t) ** 4;
const outBack = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const inOutCubic = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
/** 0 → 1 → 0 across a unit interval, for something that comes and goes. */
const bump = (t: number) => Math.sin(Math.PI * clamp01(t));

/**
 * A rubber stamp landing, t 0 → 1: it hangs large, faint and rotated, drops on
 * an accelerating curve until it meets the paper at 72%, slightly squashed,
 * then settles. Taken from the design study's measured stamp (260ms total).
 */
function stampPose(t: number) {
  if (t <= 0) return { scale: 1.42, rotation: -0.24, opacity: 0 };
  if (t < 0.72) {
    const u = t / 0.72;
    const fall = u * u * u;
    return {
      scale: THREE.MathUtils.lerp(1.42, 0.97, fall),
      rotation: THREE.MathUtils.lerp(-0.24, -0.12, fall),
      opacity: Math.min(1, u * 1.6),
    };
  }
  const settle = outQuart((t - 0.72) / 0.28);
  return { scale: THREE.MathUtils.lerp(0.97, 1, settle), rotation: -0.12, opacity: 1 };
}

/** When each of the four prints of a set appears, in stage units from the
 *  start of its step. The flash fires as it does. */
const PRINT_TIMES = [0.14, 0.3, 0.46, 0.62];

/** The row of prints above the box, ordered as Hebrew reads: side A on the right. */
const PRINT_SLOTS = [1.17, 0.39, -0.39, -1.17].map((x, index) => ({
  x,
  y: 1.48 + (index % 2 ? 0.05 : 0),
  tilt: [-0.07, 0.04, -0.03, 0.06][index],
}));

function PackageRig({
  stage,
  palette,
  fontsReady,
}: {
  stage: RefObject<number>;
  palette: Palette;
  fontsReady: boolean;
}) {
  const pointer = usePointer();
  const tilt = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  const flapFront = useRef<THREE.Group>(null);
  const flapBack = useRef<THREE.Group>(null);
  const stamp = useRef<THREE.Mesh>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const flash = useRef<THREE.AmbientLight>(null);
  const prints = useRef<(THREE.Group | null)[]>([]);
  const shown = useRef(0);

  const kraft = useMemo(() => kraftTexture(palette), [palette]);
  const tape = useMemo(() => tapeTexture(palette, fontsReady), [palette, fontsReady]);
  const label = useMemo(() => labelTexture(palette, fontsReady), [palette, fontsReady]);
  const stamps = useMemo(
    () => ({
      intact: stampTexture("תקינה", "נבדק בהשוואת תמונות", palette["ink-green"], palette, fontsReady),
      opened: stampTexture("נפתחה", "נבדק בהשוואת תמונות", palette["ink-red"], palette, fontsReady),
      inconclusive: stampTexture("דורש בדיקה", "נבדק בהשוואת תמונות", palette["ink-amber"], palette, fontsReady),
      manual: stampTexture("נבדק ידנית", "אחרי בדיקה פיזית", palette["ink-blue"], palette, fontsReady),
    }),
    [palette, fontsReady]
  );
  const photos = useMemo(() => [0, 1, 2, 3].map((side) => photoTexture(palette, side)), [palette]);
  const floor = useMemo(() => shadowTexture(), []);
  const inside = useMemo(() => new THREE.Color(palette["kraft-deep"]).multiplyScalar(0.42), [palette]);
  const body = useMemo(() => new RoundedBoxGeometry(W, H, D, 4, 0.03), []);

  useEffect(() => () => kraft.dispose(), [kraft]);
  useEffect(() => () => tape.dispose(), [tape]);
  useEffect(() => () => label.dispose(), [label]);
  useEffect(() => () => Object.values(stamps).forEach((texture) => texture.dispose()), [stamps]);
  useEffect(() => () => photos.forEach((texture) => texture.dispose()), [photos]);
  useEffect(() => () => floor.dispose(), [floor]);
  useEffect(() => () => body.dispose(), [body]);

  useFrame((state, delta) => {
    // Eased toward the scroll position rather than snapped to it, so a flick
    // of the wheel reads as motion instead of a jump cut.
    const target = stage.current ?? 0;
    shown.current += (target - shown.current) * (1 - Math.exp(-delta * 4));
    const s = shown.current;
    const time = state.clock.elapsedTime;

    // The pointer leans the whole set a little, never enough to lose the label.
    if (tilt.current) {
      tilt.current.rotation.y += (pointer.current.x * 0.22 - tilt.current.rotation.y) * 0.05;
      tilt.current.rotation.x += (pointer.current.y * 0.07 - tilt.current.rotation.x) * 0.05;
    }

    // Arrival on load: the box rises into place over 1.2s.
    const arrive = outQuart(clamp01(time / 1.2));

    // The hero's stamp lands at 1.15s, on its own clock; the box takes the
    // impact with a small dip.
    const heroStamp = clamp01((time - 1.15) / 0.26);
    const thud = bump((time - 1.34) / 0.18) * 0.022;

    const ship = clamp01(s - 1);
    if (turn.current) {
      const idle = -0.52 + Math.sin(time * 0.3) * 0.14;
      turn.current.rotation.y = idle + inOutCubic(ship) * Math.PI * 2;
      turn.current.rotation.z = bump(ship) * 0.05;
      turn.current.position.y = (1 - arrive) * -0.6 + bump(ship) * 0.32 - thud;
    }
    if (shadow.current) {
      const lift = bump(ship);
      shadow.current.scale.setScalar(1 - lift * 0.25);
      (shadow.current.material as THREE.MeshBasicMaterial).opacity = arrive * (1 - lift * 0.5);
    }

    // Prints and flashes: one set before shipping, one after arrival.
    let flashAmount = 0;
    prints.current.forEach((print, index) => {
      if (!print) return;
      const out = PRINT_TIMES[index];
      const local = s < 1.8 ? s - out : s - 2 - out;
      const leave = s < 1.8 ? clamp01((s - 1.2) / 0.3) : clamp01((s - 3.2) / 0.3);
      const appear = clamp01(local / 0.1);
      flashAmount = Math.max(flashAmount, bump(local / 0.08));
      const slot = PRINT_SLOTS[index];
      print.visible = appear > 0 && leave < 1;
      print.position.set(slot.x, slot.y - leave * 0.9, 0.5);
      print.rotation.set(0, 0, slot.tilt * (1 - appear * 0.4));
      print.scale.setScalar(appear > 0 ? Math.max(0.001, outBack(appear) * 0.58) : 0.001);
      print.traverse((child) => {
        const material = (child as THREE.Mesh).material as THREE.Material | undefined;
        if (material) material.opacity = 1 - leave;
      });
    });
    if (flash.current) flash.current.intensity = flashAmount * 2.4;

    // Verdict: the flaps tear open for "opened", sit ajar for "inconclusive".
    const verdict = s - 3;
    let open = 0;
    if (verdict > 1 / 3 && verdict < 2 / 3) open = bump((verdict - 1 / 3) * 3) * 1.25;
    else if (verdict >= 2 / 3 && verdict < 1) open = bump((verdict - 2 / 3) * 3) * 0.32;
    if (flapFront.current) flapFront.current.rotation.x = open;
    if (flapBack.current) flapBack.current.rotation.x = -open;

    // Which stamp is on the box, and how far through its landing it is.
    let kind: StampKind = "intact";
    let landing = heroStamp;
    let fade = 1 - clamp01(s / 0.25);
    if (s >= 4) {
      kind = "manual";
      landing = clamp01((s - 4.08) / 0.1);
      fade = 1;
    } else if (verdict >= 0) {
      const third = Math.min(2, Math.floor(verdict * 3));
      kind = (["intact", "opened", "inconclusive"] as const)[third];
      landing = clamp01((verdict - third / 3 - 0.03) / 0.07);
      fade = 1;
    }
    if (stamp.current) {
      const material = stamp.current.material as THREE.MeshStandardMaterial;
      if (material.map !== stamps[kind]) {
        material.map = stamps[kind];
        material.needsUpdate = true;
      }
      const pose = stampPose(landing);
      // The hero's stamp fades as the story starts rather than snapping off.
      material.opacity = pose.opacity * fade;
      stamp.current.visible = material.opacity > 0.01;
      stamp.current.scale.setScalar(pose.scale);
      stamp.current.rotation.z = pose.rotation;
    }
  });

  return (
    <group ref={tilt}>
      <hemisphereLight intensity={0.75} groundColor={palette["kraft-deep"]} />
      <directionalLight position={[4, 6, 5]} intensity={1.85} />
      <directionalLight position={[-5, 2, 3]} intensity={0.45} />
      <ambientLight ref={flash} intensity={0} />

      <mesh ref={shadow} rotation={[-Math.PI / 2, 0, 0]} position={[0, -H / 2 - 0.004, 0]}>
        <planeGeometry args={[3.1, 3.1]} />
        <meshBasicMaterial map={floor} transparent depthWrite={false} opacity={0} />
      </mesh>

      <group ref={turn}>
        <mesh geometry={body}>
          <meshStandardMaterial map={kraft} roughness={0.92} metalness={0} />
        </mesh>

        {/* Inside the carton: only seen once a flap lifts. */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, H / 2 + 0.001, 0]}>
          <planeGeometry args={[W - 0.06, D - 0.06]} />
          <meshBasicMaterial color={inside} />
        </mesh>
        <Flap ref={flapFront} side={1} kraft={kraft} tape={tape} />
        <Flap ref={flapBack} side={-1} kraft={kraft} tape={tape} />

        {/* The tape's ends, folded down over the two end faces. They stay put
            when the flaps tear open, which is how real tamper tape fails. */}
        {([1, -1] as const).map((side) => (
          <mesh key={side} position={[side * (W / 2 + 0.002), H / 2 - 0.17, 0]} rotation={[0, (side * Math.PI) / 2, 0]}>
            <planeGeometry args={[TAPE, 0.34]} />
            <TapeMaterial map={tape} />
          </mesh>
        ))}

        <mesh position={[-0.42, 0.16, D / 2 + 0.003]}>
          <planeGeometry args={[0.82, 0.5]} />
          <meshStandardMaterial map={label} roughness={0.75} />
        </mesh>

        <mesh ref={stamp} position={[0.44, -0.24, D / 2 + 0.005]} visible={false}>
          <planeGeometry args={[0.74, 0.42]} />
          <meshStandardMaterial
            map={stamps.intact}
            transparent
            depthWrite={false}
            roughness={0.9}
            polygonOffset
            polygonOffsetFactor={-2}
          />
        </mesh>
      </group>

      {PRINT_SLOTS.map((_, index) => (
        <group
          key={index}
          visible={false}
          ref={(node) => {
            prints.current[index] = node;
          }}
        >
          <mesh>
            <planeGeometry args={[1, 1.12]} />
            <meshStandardMaterial color={palette["label-paper"]} roughness={0.6} transparent />
          </mesh>
          <mesh position={[0, 0.05, 0.002]}>
            <planeGeometry args={[0.88, 0.88]} />
            <meshStandardMaterial map={photos[index]} roughness={0.5} transparent />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function TapeMaterial({ map }: { map: THREE.Texture }) {
  // Clear-coated: tamper tape is glossy plastic on matte cardboard, and that
  // contrast in sheen is most of what makes the carton read as an object.
  return (
    <meshPhysicalMaterial
      map={map}
      roughness={0.35}
      clearcoat={0.7}
      clearcoatRoughness={0.25}
      polygonOffset
      polygonOffsetFactor={-1}
    />
  );
}

/** One half of the lid, hinged on its outer edge, carrying half the tape. */
function Flap({
  ref,
  side,
  kraft,
  tape,
}: {
  ref: RefObject<THREE.Group | null>;
  side: 1 | -1;
  kraft: THREE.Texture;
  tape: THREE.Texture;
}) {
  const half = D / 2;
  const halfTape = useMemo(() => {
    const texture = tape.clone();
    texture.repeat.set(1, 0.5);
    texture.offset.set(0, side === 1 ? 0 : 0.5);
    texture.needsUpdate = true;
    return texture;
  }, [tape, side]);
  useEffect(() => () => halfTape.dispose(), [halfTape]);

  return (
    <group ref={ref} position={[0, H / 2 + FLAP / 2, (side * D) / 2]}>
      <mesh position={[0, 0, (-side * half) / 2]}>
        <boxGeometry args={[W - 0.012, FLAP, half - 0.004]} />
        <meshStandardMaterial map={kraft} roughness={0.92} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLAP / 2 + 0.001, side * (TAPE / 4 - half)]}>
        <planeGeometry args={[W + 0.004, TAPE / 2]} />
        <TapeMaterial map={halfTape} />
      </mesh>
    </group>
  );
}

// ── Painted textures ─────────────────────────────────────────────────────────
// Everything printed on the carton is drawn once onto a canvas: no image files
// to ship, and every color comes from the theme tokens.

/** A seeded generator, so the kraft grain is the same on every visit. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTexture(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context) draw(context);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function withAlpha(hex: string, alpha: number): string {
  const value = /^#[0-9a-f]{6}$/i.test(hex) ? hex : "#808080";
  const channel = (offset: number) => parseInt(value.slice(offset, offset + 2), 16);
  return `rgba(${channel(1)}, ${channel(3)}, ${channel(5)}, ${alpha})`;
}

/** Recycled cardboard: a base tone, long fibres in the darker kraft, a few
 *  pale flecks, and the corrugation showing faintly through the liner. */
function kraftTexture(palette: Palette) {
  return canvasTexture(1024, 1024, (context) => {
    const random = seeded(1042);
    context.fillStyle = palette.kraft;
    context.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 2600; i += 1) {
      const x = random() * 1024;
      const y = random() * 1024;
      const length = 8 + random() * 46;
      const angle = (random() - 0.5) * 0.5;
      context.strokeStyle = withAlpha(random() > 0.3 ? palette["kraft-deep"] : palette["label-paper"], 0.05 + random() * 0.1);
      context.lineWidth = 0.6 + random() * 1.4;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
      context.stroke();
    }
    for (let x = 0; x < 1024; x += 18) {
      context.fillStyle = withAlpha(palette["kraft-shade"], 0.07);
      context.fillRect(x, 0, 7, 1024);
    }
  });
}

/** Printed tamper tape: the phrase repeated along it, with the perforation
 *  rings that tear when it is lifted. */
function tapeTexture(palette: Palette, fontsReady: boolean) {
  return canvasTexture(2048, 256, (context) => {
    context.fillStyle = palette.tape;
    context.fillRect(0, 0, 2048, 256);
    context.fillStyle = withAlpha(palette["label-paper"], 0.92);
    context.font = `600 ${fontsReady ? 76 : 70}px ${palette["font-text"]}`;
    context.direction = "rtl";
    context.textBaseline = "middle";
    context.textAlign = "center";
    for (let x = 256; x < 2048; x += 512) context.fillText("נחתם בתמונה", x, 132);
    context.strokeStyle = withAlpha(palette["label-paper"], 0.5);
    context.lineWidth = 3;
    for (let x = 0; x < 2048; x += 512) {
      for (const y of [40, 216]) {
        context.beginPath();
        context.arc(x, y, 10, 0, Math.PI * 2);
        context.stroke();
      }
    }
  });
}

/** The shipping label. Sample data, as the app's own seed uses: delivery
 *  1042, package 2 of 4. */
function labelTexture(palette: Palette, fontsReady: boolean) {
  return canvasTexture(820, 500, (context) => {
    context.fillStyle = palette["label-paper"];
    context.fillRect(0, 0, 820, 500);
    context.fillStyle = palette["label-ink"];
    context.direction = "rtl";
    context.textAlign = "right";
    context.textBaseline = "alphabetic";
    context.font = `600 ${fontsReady ? 66 : 60}px ${palette["font-text"]}`;
    context.fillText("משלוח 1042", 770, 110);
    context.font = `400 40px ${palette["font-text"]}`;
    context.fillStyle = withAlpha(palette["label-ink"], 0.72);
    context.fillText("חבילה 2 מתוך 4", 770, 172);
    // A barcode, drawn from a seed so it never changes between visits.
    const random = seeded(4);
    context.fillStyle = palette["label-ink"];
    let x = 50;
    while (x < 770) {
      const bar = 3 + Math.floor(random() * 4) * 3;
      context.fillRect(x, 236, bar, 170);
      x += bar + 4 + Math.floor(random() * 3) * 4;
    }
    context.font = `400 30px ${palette["font-text"]}`;
    context.fillStyle = withAlpha(palette["label-ink"], 0.6);
    context.textAlign = "left";
    context.direction = "ltr";
    context.fillText("PP-1042-02", 50, 456);
  });
}

/** An ink stamp: a double rounded border, the word, and the patchy coverage of
 *  real ink, made by knocking small holes out of the finished stamp. */
function stampTexture(word: string, line: string, ink: string, palette: Palette, fontsReady: boolean) {
  return canvasTexture(740, 420, (context) => {
    const random = seeded(word.length * 97 + 13);
    context.strokeStyle = ink;
    context.fillStyle = ink;
    context.lineJoin = "round";
    context.lineWidth = 14;
    context.beginPath();
    context.roundRect(22, 22, 696, 376, 34);
    context.stroke();
    context.lineWidth = 5;
    context.beginPath();
    context.roundRect(52, 52, 636, 316, 18);
    context.stroke();

    context.direction = "rtl";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = `500 34px ${palette["font-text"]}`;
    context.fillText(line, 370, 112);
    const size = word.length > 6 ? 118 : 148;
    context.font = `900 ${fontsReady ? size : size - 10}px ${palette["font-display"]}`;
    context.fillText(word, 370, 240);

    // Knocking holes out is about alpha only, so the fill's color is irrelevant.
    context.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 1400; i += 1) {
      context.fillStyle = `rgba(0, 0, 0, ${0.25 + random() * 0.75})`;
      context.beginPath();
      context.arc(random() * 740, random() * 420, 0.6 + random() * 2.6, 0, Math.PI * 2);
      context.fill();
    }
  });
}

/** What a print shows: the carton from one of its four sides, the tape
 *  running across it at that side's angle. */
function photoTexture(palette: Palette, side: number) {
  return canvasTexture(256, 256, (context) => {
    context.fillStyle = palette["kraft-shade"];
    context.fillRect(0, 0, 256, 256);
    context.fillStyle = palette.kraft;
    context.fillRect(30, 46, 196, 170);
    context.save();
    context.translate(128, 131);
    context.rotate([0.06, -0.04, 0.1, -0.08][side]);
    context.fillStyle = palette.tape;
    context.fillRect(-18 + side * 6, -120, 34, 240);
    context.restore();
    if (side === 0) {
      context.fillStyle = palette["label-paper"];
      context.fillRect(140, 70, 66, 42);
    }
  });
}

/** A soft contact shadow under the carton, drawn once. A shadow is the absence
 *  of light in either theme, so it is black at low alpha rather than a token. */
function shadowTexture() {
  return canvasTexture(256, 256, (context) => {
    const gradient = context.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, "rgba(0, 0, 0, 0.34)");
    gradient.addColorStop(0.38, "rgba(0, 0, 0, 0.11)");
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 256, 256);
  });
}
