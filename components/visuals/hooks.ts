"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";
const subscribe = (cb: () => void) => {
  const m = window.matchMedia(QUERY);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** True when the visitor asked for less motion. The scenes then show their finished state and never animate. */
export const useReducedMotion = () => useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);

/** True while the element is on screen, so a scene only runs (and costs anything) when someone can see it. */
export function useInView<T extends Element>(ref: React.RefObject<T | null>, margin = "0px") {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: margin, threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return inView;
}

/** How much faster than real time the scenes play. 1 is the original pace. */
export const SCENE_SPEED = 1.45;

/**
 * A looping clock in milliseconds (0 up to `total`, then back to 0) that only ticks while `run` is true and resumes where it
 * stopped. Each scene derives everything it shows from this one number, so a scene is just a pure function of time.
 */
export function useSceneClock(total: number, run: boolean, tickMs = 50) {
  const [ms, setMs] = useState(0);
  const base = useRef(0);
  useEffect(() => {
    if (!run) return;
    const start = performance.now() - base.current / SCENE_SPEED;
    const id = setInterval(() => {
      const elapsed = ((performance.now() - start) * SCENE_SPEED) % total;
      base.current = elapsed;
      setMs(elapsed);
    }, tickMs);
    return () => clearInterval(id);
  }, [run, total, tickMs]);
  return ms;
}

/** 0 before `from`, 1 after `to`, easing in between. */
export const progress = (ms: number, from: number, to: number) => Math.min(1, Math.max(0, (ms - from) / (to - from)));

/** The first part of `text` that has been typed by now, at `perChar` ms per character from `from`. */
export const typed = (text: string, ms: number, from: number, perChar: number) => text.slice(0, Math.max(0, Math.floor((ms - from) / perChar)));
