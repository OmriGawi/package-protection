import { useEffect, useState } from "react";

/**
 * What the entry page (`/welcome`) needs to know before it decides how much to
 * animate. Both questions are asked once per mount and the answers drive the
 * same switch: a still hero instead of the WebGL scene and the scroll-scrubbed
 * story.
 */

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function readReducedMotion(): boolean {
  // jsdom and some embedded browsers have no matchMedia at all. Treating that
  // as "no preference" would animate for someone we cannot ask, so the absence
  // of an answer reads as a request for stillness.
  if (typeof window.matchMedia !== "function") return true;
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/** Follows the OS setting live: turning it on mid-visit stills the page. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(readReducedMotion);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia(REDUCED_MOTION_QUERY);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    query.addEventListener?.("change", onChange);
    return () => query.removeEventListener?.("change", onChange);
  }, []);

  return reduced;
}

/**
 * Whether this browser can create a WebGL context at all — blocked by policy,
 * a blacklisted GPU, or a remote-desktop session are all real on company
 * machines. Checked with a throwaway canvas so the real one is only mounted
 * when it will work; the scene's error boundary catches what this misses.
 */
export function hasWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!context) return false;
    // Hand the context straight back: browsers cap how many can be live.
    (context as WebGLRenderingContext).getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}
