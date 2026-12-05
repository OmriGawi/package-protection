import { useEffect, useState } from "react";

/**
 * The resolved values of a few `index.css` color tokens, for code that paints
 * outside CSS — the entry page's WebGL scene, whose materials cannot read
 * `var(--brand)`. Re-read whenever the theme can have changed: the header
 * toggle flips `data-theme`, and the OS can flip `prefers-color-scheme`.
 *
 * Only the `#rrggbb` part of a value is kept. A WebGL material takes its
 * opacity separately, and three's color parser rejects `#rrggbbaa`.
 */
export function readTokens<Name extends string>(names: readonly Name[]): Record<Name, string> {
  const style = getComputedStyle(document.documentElement);
  const tokens = {} as Record<Name, string>;
  for (const name of names) {
    const value = style.getPropertyValue(`--${name}`).trim();
    tokens[name] = /^#[0-9a-f]{6}/i.test(value) ? value.slice(0, 7) : value;
  }
  return tokens;
}

export function useThemeTokens<Name extends string>(names: readonly Name[]): Record<Name, string> {
  const key = names.join(",");
  const [tokens, setTokens] = useState(() => readTokens(names));

  useEffect(() => {
    const list = key.split(",") as Name[];
    // Keep the same object when nothing changed: the 3D scene rebuilds every
    // painted texture when this identity changes, and the first refresh runs
    // straight after mount with exactly the values the initial state read.
    const refresh = () => {
      const next = readTokens(list);
      setTokens((previous) => (list.every((name) => previous[name] === next[name]) ? previous : next));
    };
    refresh();

    const observer = new MutationObserver(refresh);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const query = window.matchMedia?.("(prefers-color-scheme: dark)");
    query?.addEventListener?.("change", refresh);
    return () => {
      observer.disconnect();
      query?.removeEventListener?.("change", refresh);
    };
  }, [key]);

  return tokens;
}
