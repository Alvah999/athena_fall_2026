"use client";

import { useEffect, useState } from "react";

/**
 * True when the visitor asked for reduced motion. The pre-hydration script in
 * `layout.tsx` writes `data-motion` before paint, so the very first hydrated
 * frame already agrees with the CSS and the 3D shell's decision.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      const attr = document.documentElement.dataset.motion;
      setReduced(attr === "reduced" || (attr !== "full" && query.matches));
    };
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reduced;
}
