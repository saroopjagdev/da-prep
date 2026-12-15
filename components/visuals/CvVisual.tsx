"use client";

import { useRef } from "react";
import VisualFrame, { Cursor } from "./VisualFrame";
import { progress, typed, useInView, useReducedMotion, useSceneClock } from "./hooks";

// One loop: the cursor finds a vague phrase, it is struck through, a comment appears, it is rewritten with a number and the score climbs.
const TOTAL = 12000;
const DONE = 9600;
const OLD = "enjoys working in a team";
const NEW = "led a 12-member robotics club to a regional final";
const CHECKS: [string, number][] = [
  ["Evidence", 7600],
  ["Numbers", 8100],
  ["Tailored", 8600],
];

export default function CvVisual() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reduced = useReducedMotion();
  const clock = useSceneClock(TOTAL, inView && !reduced);
  const ms = reduced ? DONE : clock;

  const cursor = progress(ms, 800, 2000);
  const strike = progress(ms, 2200, 2900);
  const comment = progress(ms, 3000, 3500) - progress(ms, 5600, 6000);
  const rewriting = ms >= 4300;
  const newText = reduced ? NEW : typed(NEW, ms, 4300, 55);
  const score = Math.round(68 + 16 * progress(ms, 6000, 7400));
  const cursorGone = ms >= 4300;

  return (
    <div ref={ref}>
      <VisualFrame>
        <div className="relative rounded-2xl border border-line bg-white p-5 shadow-[0_24px_50px_-24px_rgba(19,51,77,0.45)]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold">Alex Taylor</p>
              <p className="text-[11px] text-muted">Personal statement · Degree apprenticeship</p>
            </div>
            <span
              className={`rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums transition-colors duration-500 ${score >= 80 ? "bg-mint-50 text-mint-600" : "bg-sun-50 text-sun-600"}`}
            >
              {score} / 100
            </span>
          </div>

          <p className="mt-4 text-[13px] leading-[1.9]">
            I am a hard-working student who{" "}
            <span className="relative inline-block">
              <span className={`transition-colors duration-300 ${strike > 0 && !rewriting ? "rounded bg-coral-50 text-coral-600" : ""} ${rewriting ? "hidden" : ""}`}>{OLD}</span>
              {!rewriting && <span className="absolute left-0 top-1/2 h-[2px] bg-coral-600" style={{ width: `${strike * 100}%` }} />}
              {rewriting && <mark className="rounded bg-brand-100 px-0.5 text-ink">{newText}</mark>}
            </span>
            . In Year 12 I rebuilt our school robotics scoring system and presented it to the head of sixth form.
          </p>

          {/* Filler lines so it reads as a real document */}
          <div className="mt-3 space-y-2">
            {[92, 100, 86, 64].map((w, i) => (
              <div key={i} className="h-2 rounded-full bg-line" style={{ width: `${w}%` }} />
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5 text-[11px] font-bold">
            {CHECKS.map(([name, at]) => (
              <span key={name} className={`rounded-md bg-mint-50 px-2 py-1 text-mint-600 transition-all duration-300 ${ms >= at ? "scale-100 opacity-100" : "scale-75 opacity-0"}`}>
                ✓ {name}
              </span>
            ))}
          </div>

          {/* Comment bubble */}
          <div
            className="absolute -right-2 top-[84px] z-10 w-[210px] rounded-xl border border-line bg-white p-3 text-xs shadow-[0_18px_40px_-16px_rgba(19,51,77,0.5)] sm:-right-6"
            style={{ opacity: comment, transform: `translateY(${(1 - comment) * 10}px) scale(${0.96 + comment * 0.04})` }}
          >
            <p className="font-bold text-coral-600">Too vague</p>
            <p className="mt-0.5 text-muted">Say what you did and add a number: how many members?</p>
          </div>

          {!cursorGone && (
            <Cursor
              className="pointer-events-none"
              tag="Level6"
              style={{ left: `${78 - 38 * cursor}%`, top: `${72 - 38 * cursor}%`, opacity: progress(ms, 700, 1000) - progress(ms, 4000, 4300), transition: "opacity 200ms" }}
            />
          )}
        </div>
      </VisualFrame>
    </div>
  );
}
