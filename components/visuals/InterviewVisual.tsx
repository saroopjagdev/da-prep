"use client";

import { useRef } from "react";
import VisualFrame from "./VisualFrame";
import { progress, typed, useInView, useReducedMotion, useSceneClock } from "./hooks";

// One loop: you speak (waveform and live transcript), it is marked, the score fills, behaviours pop in and your own words are quoted.
const TOTAL = 13500;
const DONE = 11200;
const ANSWER = "In Year 11 I led a four-person robotics group. We were behind on the build, so I split the jobs by who was strongest at each, and we finished two days early.";
const EVIDENCE = "I split the jobs by who was strongest at each";
const BARS = 26;
const CHIPS: [string, boolean, number][] = [
  ["Situation", true, 8800],
  ["Task", true, 9150],
  ["Action", true, 9500],
  ["Result", false, 9850],
];
const R = 38;
const CIRC = 2 * Math.PI * R;

export default function InterviewVisual() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reduced = useReducedMotion();
  const clock = useSceneClock(TOTAL, inView && !reduced, 40);
  const ms = reduced ? DONE : clock;

  const speaking = ms >= 600 && ms < 6800;
  const text = reduced ? ANSWER : typed(ANSWER, ms, 800, 34);
  const doneTyping = text.length >= ANSWER.length;
  const marking = ms >= 6900 && ms < 8200;
  const score = Math.round(72 * progress(ms, 8200, 9300));
  const quote = ms >= 8800;
  const feedback = progress(ms, 10300, 10900);
  const secs = Math.min(48, Math.floor(Math.max(0, ms - 600) / 130));

  const before = doneTyping ? ANSWER.slice(0, ANSWER.indexOf(EVIDENCE)) : text;
  const after = doneTyping ? ANSWER.slice(ANSWER.indexOf(EVIDENCE) + EVIDENCE.length) : "";

  return (
    <div ref={ref}>
      <VisualFrame>
        <div className="relative rounded-2xl border border-line bg-white p-5 shadow-[0_24px_50px_-24px_rgba(19,51,77,0.45)]">
          <div className="flex items-center justify-between text-xs font-semibold text-muted">
            <span>Mock interview · Motivation</span>
            <span className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${speaking ? "animate-pulse bg-coral-600" : "bg-line-strong"}`} />
              {speaking ? "REC" : "Done"} <span className="font-mono">0:{String(secs).padStart(2, "0")}</span>
            </span>
          </div>

          <p className="mt-3 text-[15px] font-bold leading-snug">Tell us about a time you worked in a team.</p>

          {/* Live waveform */}
          <div className="mt-3 flex h-10 items-center justify-center gap-[3px] rounded-lg bg-soft">
            {Array.from({ length: BARS }).map((_, i) => {
              const h = speaking ? 6 + 26 * Math.abs(Math.sin(ms / 170 + i * 0.7) * Math.cos(ms / 410 + i * 0.3)) : 4;
              return <span key={i} className="w-[3px] rounded-full bg-brand-600/70 transition-[height] duration-100" style={{ height: h }} />;
            })}
          </div>

          <p className="mt-3 min-h-[92px] rounded-lg border border-line bg-soft p-3 text-[13px] leading-relaxed">
            {before}
            {doneTyping && <mark className={`rounded px-0.5 transition-colors duration-500 ${quote ? "bg-brand-100 text-ink" : "bg-transparent"}`}>{EVIDENCE}</mark>}
            {after}
            {!doneTyping && speaking && <span className="ml-0.5 inline-block h-3.5 w-0.5 animate-pulse bg-ink align-middle" />}
          </p>

          <div className="mt-4 flex items-center gap-4">
            <div className="relative h-[84px] w-[84px] shrink-0">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                <circle cx="50" cy="50" r={R} fill="none" stroke="#dde3e3" strokeWidth="9" />
                <circle cx="50" cy="50" r={R} fill="none" stroke="#007e82" strokeWidth="9" strokeLinecap="round" strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - score / 100)} />
              </svg>
              <div className="absolute inset-0 grid place-items-center text-center">
                <div>
                  <p className="text-xl font-bold leading-none">{marking ? "…" : score}</p>
                  <p className="text-[9px] font-bold uppercase tracking-wide text-muted">{marking ? "marking" : "of 100"}</p>
                </div>
              </div>
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                {CHIPS.map(([name, ok, at]) => {
                  const on = ms >= at;
                  return (
                    <span
                      key={name}
                      className={`rounded-md px-2 py-1 transition-all duration-300 ${on ? "scale-100 opacity-100" : "scale-75 opacity-0"} ${ok ? "bg-mint-50 text-mint-600" : "bg-coral-50 text-coral-600"}`}
                    >
                      {ok ? "✓" : "✗"} {name}
                    </span>
                  );
                })}
              </div>
              <p className="text-xs leading-snug text-muted" style={{ opacity: feedback, transform: `translateY(${(1 - feedback) * 8}px)` }}>
                Add a number: how did you measure &quot;early&quot;?
              </p>
            </div>
          </div>
        </div>
      </VisualFrame>
    </div>
  );
}
