import { useRef, type ReactNode } from "react";
import { useFadeIn } from "../lib/useMotion";

/** Fades its content in as it mounts — for a panel opened in place. A plain
 *  block wrapper, so it adds no layout of its own. */
export function FadeIn({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useFadeIn(ref);
  return <div ref={ref}>{children}</div>;
}
