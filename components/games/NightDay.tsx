"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameStage, StageButton, useKeys } from "@/components/games/stage";
import type { GameProps, GameResult } from "@/components/games/types";
import { PREDICT, predictSummary, predictTrials, type DayNight } from "@/lib/games/tasks";

const pct = (n: number | null) => (n === null ? "none" : `${Math.round(n * 100)}%`);
const COLOURS = ["#0f766e", "#b45309", "#7c3aed", "#be123c", "#1d4ed8", "#4d7c0f", "#c2410c", "#0e7490"];

/** Eight abstract icons. The same icon always looks the same, so a pair can be learned. */
function Icon({ n }: { n: number }) {
  const f = COLOURS[n];
  return (
    <svg viewBox="0 0 60 60" className="h-14 w-14" aria-hidden="true">
      {n === 0 && <circle cx="30" cy="30" r="22" fill={f} />}
      {n === 1 && <rect x="9" y="9" width="42" height="42" rx="4" fill={f} />}
      {n === 2 && <polygon points="30,6 54,52 6,52" fill={f} />}
      {n === 3 && <polygon points="30,5 55,30 30,55 5,30" fill={f} />}
      {n === 4 && <polygon points="17,6 43,6 56,30 43,54 17,54 4,30" fill={f} />}
      {n === 5 && <path d="M22 6h16v16h16v16H38v16H22V38H6V22h16z" fill={f} />}
      {n === 6 && <circle cx="30" cy="30" r="20" fill="none" stroke={f} strokeWidth="9" />}
      {n === 7 && <polygon points="30,5 37,22 56,23 41,35 46,54 30,43 14,54 19,35 4,23 23,22" fill={f} />}
    </svg>
  );
}

const Moon = () => (
  <svg viewBox="0 0 60 60" className="h-12 w-12" aria-hidden="true">
    <path d="M40 8a24 24 0 1 0 12 36A20 20 0 0 1 40 8z" fill="#e2e8f0" />
  </svg>
);
const Sun = () => (
  <svg viewBox="0 0 60 60" className="h-12 w-12" aria-hidden="true">
    <circle cx="30" cy="30" r="12" fill="#f59e0b" />
    {Array.from({ length: 8 }, (_, i) => (
      <line key={i} x1="30" y1="6" x2="30" y2="14" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" transform={`rotate(${i * 45} 30 30)`} />
    ))}
  </svg>
);

type Phase = "choose" | "confidence" | "outcome";

function result(trials: ReturnType<typeof predictTrials>, choices: (DayNight | null)[], conf: (number | null)[]): GameResult {
  const s = predictSummary(trials, choices, conf);
  const gain = s.early !== null && s.late !== null ? s.late - s.early : null;
  return {
    headline: s.learned === null ? "Not enough answers" : `Backed the likelier side ${pct(s.learned)} of the time once learning`,
    stats: [
      { label: "Backed the likelier side (after the first 16 scored rounds)", value: pct(s.learned) },
      { label: "First half of the scored rounds", value: pct(s.early) },
      { label: "Second half", value: pct(s.late) },
      { label: "Backed the likelier side after a surprise", value: pct(s.afterSurprise) },
      ...(s.meanConfidence !== null ? [{ label: "Average confidence on the last eight (0 to 10)", value: s.meanConfidence.toFixed(1) }] : []),
      { label: "Rounds with no answer", value: String(s.missed) },
    ],
    reading: [
      "Each pair of icons leans towards Night or Day most of the time but not always, so one surprise tells you little. The task looks at how well you learn which way each pair leans from the outcomes, and how sensibly you act on uncertain evidence.",
      gain !== null ? (gain > 0.05 ? "You were more often on the likelier side in the second half: you learned from the outcomes." : gain < -0.05 ? "You were less often on the likelier side in the second half. Switching after a single surprise is a common cause: keep a rough tally for each pair instead." : "Your accuracy stayed about the same across the run.") : "Too few answers to compare the two halves.",
      s.afterSurprise !== null && s.afterSurprise < 0.6 ? "After a surprise you often changed sides. A pair that has gone one way four times out of five will still go the other way now and then, and that is not a reason to change." : "You mostly stayed with the likelier side after a surprise, which is the sensible approach.",
      s.meanConfidence !== null && s.ratedRight !== null ? (Math.abs(s.meanConfidence / 10 - s.ratedRight) < 0.2 ? "Your confidence matched how often you were right." : s.meanConfidence / 10 > s.ratedRight ? "You were more confident than your answers justified. Rate confidence on your tally for the pair, not on the last result." : "You were less confident than your answers justified: your tally was better than you felt.") : "",
    ].filter(Boolean),
  };
}

export default function NightDay({ seed, onFinish }: GameProps) {
  const trials = useMemo(() => predictTrials(seed), [seed]);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>("choose");
  const [pick, setPick] = useState<DayNight | null>(null);
  const [rating, setRating] = useState(5);
  const [left, setLeft] = useState<number>(PREDICT.decideMs);
  const choices = useRef<(DayNight | null)[]>([]);
  const confs = useRef<(number | null)[]>([]);
  const pickRef = useRef<DayNight | null>(null);
  const t = trials[i];

  function choose(side: DayNight) {
    if (phase !== "choose") return;
    pickRef.current = side;
    setPick(side);
  }

  // The decision timer: three seconds, and the side picked when it ends is the answer.
  useEffect(() => {
    if (phase !== "choose") return;
    const start = performance.now();
    const id = window.setInterval(() => {
      const spent = performance.now() - start;
      setLeft(Math.max(0, PREDICT.decideMs - spent));
      if (spent >= PREDICT.decideMs) {
        window.clearInterval(id);
        choices.current[i] = pickRef.current;
        setPhase(t.confidence && pickRef.current ? "confidence" : "outcome");
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [phase, i, t.confidence]);

  // The outcome fills the screen for about two seconds, then the next round starts.
  useEffect(() => {
    if (phase !== "outcome") return;
    const id = window.setTimeout(() => {
      if (i + 1 >= trials.length) {
        onFinish(result(trials, choices.current, confs.current));
        return;
      }
      pickRef.current = null;
      setPick(null);
      setLeft(PREDICT.decideMs);
      setI(i + 1);
      setPhase("choose");
    }, PREDICT.feedbackMs);
    return () => window.clearTimeout(id);
  }, [phase, i, trials, onFinish]);

  useKeys((k) => {
    if (k === "q" || k === "Q" || k === "ArrowLeft") choose("night");
    if (k === "p" || k === "P" || k === "ArrowRight") choose("day");
  });

  const practice = !t.scored;
  const label = practice ? `Practice ${i + 1} of ${PREDICT.practice}` : `Round ${i + 1} of ${trials.length}`;
  const status =
    phase === "choose"
      ? practice
        ? "Practice round: not scored. Which does this pair usually lead to? You can change your mind until the bar runs out."
        : "Which does this pair usually lead to? You can change your mind until the bar runs out."
      : phase === "confidence"
        ? "How confident are you in your prediction?"
        : `The actual outcome is: ${t.outcome === "day" ? "Day" : "Night"}`;

  if (phase === "outcome") {
    const day = t.outcome === "day";
    return (
      <GameStage title="Night and Day" left={label} progress={(i + 1) / trials.length} status={status}>
        <div className={`grid h-64 place-items-center rounded-2xl ${day ? "bg-gradient-to-b from-sky-300 to-amber-100 text-slate-800" : "bg-gradient-to-b from-slate-900 to-indigo-950 text-white"}`} role="img" aria-label={`The actual outcome is ${day ? "Day" : "Night"}`}>
          <div className="grid place-items-center gap-2">
            {day ? <Sun /> : <Moon />}
            <p className="text-xl font-bold">{day ? "Day" : "Night"}</p>
          </div>
        </div>
      </GameStage>
    );
  }

  return (
    <GameStage title="Night and Day" left={label} progress={i / trials.length} status={status}>
      <div className="mx-auto max-w-md space-y-4">
        <div className="mx-auto flex w-fit items-center gap-4 rounded-xl bg-white px-6 py-3 shadow-lg" role="img" aria-label="A pair of icons">
          <Icon n={t.icons[0]} />
          <Icon n={t.icons[1]} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {(["night", "day"] as const).map((side) => {
            const on = pick === side;
            const off = pick !== null && !on;
            return (
              <button
                key={side}
                type="button"
                disabled={phase !== "choose"}
                onClick={() => choose(side)}
                aria-pressed={on}
                className={`grid h-32 place-items-center gap-1 rounded-2xl border-2 px-3 text-center transition ${side === "night" ? "bg-slate-900 text-white" : "bg-amber-100 text-slate-800"} ${on ? "border-white ring-4 ring-brand-500" : "border-transparent"} ${off ? "opacity-40" : ""}`}
              >
                {side === "night" ? <Moon /> : <Sun />}
                <span className="font-bold">{side === "night" ? "Night" : "Day"}</span>
                <span className="rounded bg-black/25 px-2 py-0.5 text-xs font-bold text-white">{side === "night" ? "Q" : "P"}</span>
              </button>
            );
          })}
        </div>
        {phase === "choose" ? (
          <>
            <div className="h-2 rounded-full bg-white/15" aria-hidden="true">
              <div className="h-full rounded-full bg-brand-500" style={{ width: `${(left / PREDICT.decideMs) * 100}%` }} />
            </div>
            <p className="min-h-5 text-center text-sm text-white/80">{pick ? `You have predicted: ${pick === "day" ? "Day" : "Night"}` : " "}</p>
          </>
        ) : (
          <div className="space-y-3 rounded-xl bg-white/10 p-4">
            <label className="block text-sm font-medium" htmlFor="conf">
              On a scale of 0 to 10, how confident are you in your prediction? <span className="font-bold">{rating}</span>
            </label>
            <input id="conf" type="range" min={0} max={10} step={1} value={rating} onChange={(e) => setRating(+e.target.value)} className="w-full accent-teal-400" />
            <div className="flex justify-between text-xs text-white/60">
              <span>Not at all</span>
              <span>Completely</span>
            </div>
            <div className="text-center">
              <StageButton
                kind="primary"
                onClick={() => {
                  confs.current[i] = rating;
                  setPhase("outcome");
                }}
              >
                Confirm
              </StageButton>
            </div>
          </div>
        )}
      </div>
    </GameStage>
  );
}
