"use client";

import { useRef } from "react";
import VisualFrame, { Cursor } from "./VisualFrame";
import { progress, useInView, useReducedMotion, useSceneClock } from "./hooks";

// One loop: the clock runs, a chart grows, the cursor picks B, it turns green and the working appears.
const TOTAL = 10500;
const DONE = 7800;
const OPTIONS = ["15%", "20%", "25%", "48%"];

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export default function TestsVisual() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reduced = useReducedMotion();
  const clock = useSceneClock(TOTAL, inView && !reduced);
  const ms = reduced ? DONE : clock;

  const secondsLeft = 161 - Math.floor(Math.min(ms, 6500) / 1000);
  const bars = progress(ms, 400, 1600);
  const cursor = progress(ms, 2800, 4200);
  const picked = ms >= 4400;
  const marked = ms >= 5200;
  const working = progress(ms, 5600, 6200);
  const filled = ms >= 6600 ? 4 : 3;

  return (
    <div ref={ref}>
      <VisualFrame>
        <div className="relative rounded-2xl border border-line bg-white p-5 shadow-[0_24px_50px_-24px_rgba(19,51,77,0.45)]">
          <div className="flex items-center justify-between text-xs font-semibold text-muted">
            <span>Numerical reasoning · Question 4 of 10</span>
            <span className={`rounded-md bg-soft px-2 py-1 font-mono transition-colors ${marked ? "text-muted" : "text-ink"}`}>{mmss(secondsLeft)}</span>
          </div>

          <div className="mt-2 flex gap-1" aria-hidden>
            {Array.from({ length: 10 }).map((_, i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i < filled ? "bg-brand-600" : i === filled ? "bg-brand-100" : "bg-line"}`} />
            ))}
          </div>

          {/* Chart that grows in */}
          <div className="mt-4 flex items-end gap-6 rounded-xl bg-soft px-5 pb-3 pt-4">
            {[
              ["Last year", 240, "bg-brand-100"],
              ["This year", 288, "bg-brand-600"],
            ].map(([label, v, color]) => (
              <div key={label as string} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[11px] font-bold text-muted">£{v as number}k</span>
                <div className={`w-full rounded-t-md ${color as string}`} style={{ height: ((v as number) / 288) * 72 * bars }} />
                <span className="text-[10px] font-semibold text-muted">{label as string}</span>
              </div>
            ))}
          </div>

          <p className="mt-4 text-[15px] font-semibold leading-snug">Revenue rose from £240k to £288k. What was the percentage increase?</p>

          <ul className="mt-3 grid grid-cols-2 gap-2 text-sm font-semibold">
            {OPTIONS.map((o, i) => {
              const isB = i === 1;
              const state = isB && marked ? "border-mint-600 bg-mint-50 text-mint-600" : isB && picked ? "border-brand-600 bg-brand-50 text-brand-700" : marked ? "border-line bg-white text-muted/70" : "border-line bg-white";
              return (
                <li key={o} className={`flex items-center justify-between rounded-lg border px-3 py-2 transition-all duration-300 ${state} ${isB && picked && !marked ? "scale-[1.03]" : "scale-100"}`}>
                  <span>
                    {String.fromCharCode(65 + i)}. {o}
                  </span>
                  {isB && marked && <span>✓</span>}
                </li>
              );
            })}
          </ul>

          <div
            className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-700"
            style={{ opacity: working, transform: `translateY(${(1 - working) * 8}px)` }}
          >
            <strong>Working:</strong> £288k − £240k = £48k, and £48k ÷ £240k = <strong>20%</strong>.
          </div>

          <Cursor
            className="pointer-events-none"
            style={{ left: `${88 - 16 * cursor}%`, top: `${92 - 18 * cursor}%`, opacity: progress(ms, 2700, 3000) - progress(ms, 4800, 5200), transition: "opacity 200ms" }}
          />
        </div>
      </VisualFrame>
    </div>
  );
}
