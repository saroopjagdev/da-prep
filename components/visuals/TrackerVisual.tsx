"use client";

import { useRef } from "react";
import VisualFrame, { Cursor } from "./VisualFrame";
import { progress, useInView, useReducedMotion, useSceneClock } from "./hooks";

// One loop: an employer flips from "Opening soon" to "Open now", an alert slides in, the cursor taps Track, and the row is saved.
const TOTAL = 9500;
const DONE = 6200; // what a visitor with reduced motion sees: the finished state

type Row = { name: string; role: string };
const ROWS: Row[] = [
  { name: "Barclays", role: "Degree Apprenticeship" },
  { name: "Rolls-Royce", role: "Engineering" },
  { name: "Arup", role: "Engineering" },
  { name: "BAE Systems", role: "Engineering" },
];

const PILL = {
  open: "bg-mint-50 text-mint-600 ring-1 ring-mint-600/20",
  soon: "bg-sun-50 text-sun-600 ring-1 ring-sun-600/20",
  closing: "bg-coral-50 text-coral-600 ring-1 ring-coral-600/20",
  closed: "bg-soft text-muted ring-1 ring-line",
};

export default function TrackerVisual() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reduced = useReducedMotion();
  const clock = useSceneClock(TOTAL, inView && !reduced);
  const ms = reduced ? DONE : clock;

  const opened = ms >= 2200; // Rolls-Royce flips to open
  const toast = progress(ms, 2200, 2700) - progress(ms, 5600, 6100); // alert slides in, then out
  const cursor = progress(ms, 3000, 3900);
  const tracked = ms >= 4200;
  const flash = ms >= 2200 && ms < 3400;

  return (
    <div ref={ref}>
      <VisualFrame>
        <div className="relative rounded-2xl border border-line bg-white p-4 shadow-[0_24px_50px_-24px_rgba(19,51,77,0.45)]">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <p className="text-sm font-bold">Opportunities tracker</p>
            <div className="flex gap-1.5 text-[10px] font-bold">
              <span className="rounded-full bg-mint-50 px-2 py-0.5 text-mint-600">Open now</span>
              <span className="rounded-full bg-sun-50 px-2 py-0.5 text-sun-600">Opening soon</span>
            </div>
          </div>

          <ul className="divide-y divide-line">
            {ROWS.map((r, i) => {
              const status =
                i === 0 ? ["Open now", PILL.open] : i === 1 ? (opened ? ["Open now", PILL.open] : ["Opening soon", PILL.soon]) : i === 2 ? ["Closes in 6 days", PILL.closing] : ["Closed", PILL.closed];
              return (
                <li key={r.name} className={`flex items-center justify-between gap-3 px-1 py-3 transition-colors duration-500 ${i === 1 && flash ? "bg-brand-50" : ""}`}>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{r.name}</p>
                    <p className="truncate text-xs text-muted">{r.role}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition-all duration-300 ${status[1]} ${i === 1 && flash ? "scale-110" : "scale-100"}`}
                    >
                      {status[0]}
                    </span>
                    {i === 1 && (
                      <span
                        className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-all duration-300 ${
                          tracked ? "bg-brand-600 text-white" : "border border-line-strong bg-white text-ink"
                        }`}
                      >
                        {tracked ? "✓ Tracking" : "+ Track"}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          <p className={`mt-1 rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-700 transition-all duration-500 ${tracked ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"}`}>
            Added to your tracker. We&apos;ll email you before it closes.
          </p>

          {/* Alert that slides in from the top */}
          <div
            className="absolute -top-4 right-3 z-10 flex w-[260px] items-center gap-3 rounded-xl border border-line bg-white p-3 shadow-[0_18px_40px_-16px_rgba(19,51,77,0.5)]"
            style={{ opacity: toast, transform: `translateY(${(1 - toast) * -16}px) scale(${0.96 + toast * 0.04})` }}
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-600 text-white">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                <path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
              </svg>
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold">Rolls-Royce is now open</p>
              <p className="truncate text-[11px] text-muted">Degree apprenticeships · just now</p>
            </div>
          </div>

          <Cursor
            className="pointer-events-none"
            tag={cursor > 0.05 ? "You" : undefined}
            style={{ left: `${46 + 38 * cursor}%`, top: `${84 - 36 * cursor}%`, opacity: progress(ms, 2900, 3200) - progress(ms, 4900, 5300), transition: "opacity 200ms" }}
          />
        </div>
      </VisualFrame>
    </div>
  );
}
