"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Fades and lifts its content in as it scrolls into view, once. Content is fully visible in the server HTML and for anyone
 * with reduced motion, and anything already on screen at load stays put; only blocks below the fold start hidden.
 */
export default function Reveal({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"visible" | "hidden" | "shown">("visible");

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return; // already in view
    // Start below-the-fold blocks hidden once the page is interactive.
    setState("hidden");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState("shown");
          io.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const motion =
    state === "hidden"
      ? "translate-y-12 opacity-0"
      : state === "shown"
        ? "translate-y-0 opacity-100 transition duration-700 ease-out"
        : "translate-y-0 opacity-100";
  return (
    <div ref={ref} className={`${motion} ${className}`} style={state === "shown" && delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </div>
  );
}
