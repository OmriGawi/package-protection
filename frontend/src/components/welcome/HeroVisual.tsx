import { Component, lazy, Suspense, useMemo, type ReactNode, type RefObject } from "react";
import { hasWebGL } from "../../lib/motion";
import { StaticHero } from "./StaticHero";

/**
 * Picks between the 3D scene and the still picture. The scene is a separate
 * chunk (three.js and react-three-fiber), fetched only on this path and only
 * when it will actually be shown: a reduced-motion visitor or a browser with no
 * WebGL never downloads it.
 */
const HeroScene = lazy(() => import("./HeroScene"));

export function HeroVisual({ still, stage }: { still: boolean; stage: RefObject<number> }) {
  // Asked only when the answer matters, and then once: whether the GPU is
  // there does not change during a visit, and each probe costs a context.
  const webgl = useMemo(() => !still && hasWebGL(), [still]);

  if (still || !webgl) return <StaticHero />;

  return (
    <SceneBoundary fallback={<StaticHero />}>
      <Suspense fallback={<StaticHero />}>
        <HeroScene stage={stage} />
      </Suspense>
    </SceneBoundary>
  );
}

/** A context that is lost or refused after the check above — a GPU reset, a
 *  driver that lies about support — throws from inside the canvas. The page
 *  around it is unaffected; the picture just goes still. */
class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
