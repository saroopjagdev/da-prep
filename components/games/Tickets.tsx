"use client";

import { useMemo } from "react";
import { GameStage, Key, StageButton, useKeys, useTrialLoop, type TrialResponse } from "@/components/games/stage";
import type { GameProps, GameResult } from "@/components/games/types";
import { mean } from "@/lib/games/logic";
import { ticketTrials, type Ticket, type TicketShape } from "@/lib/games/tasks";

const COUNT = 80;
const HINT_TRIALS = 12;
const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)}%` : "none");

function Shape({ shape }: { shape: TicketShape }) {
  const f = { fill: "#0f766e" };
  return (
    <svg viewBox="0 0 100 100" className="h-12 w-12" aria-label={`A ${shape}`} role="img">
      {shape === "circle" && <circle cx="50" cy="50" r="36" {...f} />}
      {shape === "oval" && <ellipse cx="50" cy="50" rx="42" ry="28" {...f} />}
      {shape === "square" && <rect x="16" y="16" width="68" height="68" {...f} />}
      {shape === "triangle" && <polygon points="50,12 90,86 10,86" {...f} />}
      {shape === "star" && <polygon points="50,6 61,38 95,38 67,58 78,92 50,71 22,92 33,58 5,38 39,38" {...f} />}
    </svg>
  );
}

function result(trials: Ticket[], res: TrialResponse[]): GameResult {
  const rows = trials.slice(0, res.length).map((t, i) => ({ t, ok: res[i].answer === t.answer, rt: res[i].rt }));
  const rt = (xs: typeof rows) => mean(xs.filter((x) => x.ok && x.rt !== null).map((x) => x.rt as number));
  const stay = rows.filter((x) => !x.t.switched);
  const sw = rows.filter((x) => x.t.switched);
  const cost = rt(sw) - rt(stay);
  return {
    headline: `${pct(rows.filter((x) => x.ok).length, rows.length)} correct`,
    stats: [
      { label: "Accuracy", value: pct(rows.filter((x) => x.ok).length, rows.length) },
      { label: "Speed when the rule stayed", value: `${Math.round(rt(stay))} ms` },
      { label: "Speed when the rule switched", value: `${Math.round(rt(sw))} ms` },
      { label: "Accuracy after a switch", value: pct(sw.filter((x) => x.ok).length, sw.length) },
    ],
    reading: [
      Number.isFinite(cost) && cost > 40 ? `Switching between the two rules cost you about ${Math.round(cost)} ms each time: normal, and the thing this task measures.` : "Switching rules cost you very little time: a flexible pattern.",
      rows.filter((x) => !x.ok).length > rows.length / 4 ? "Over a quarter of answers were wrong: slow slightly and read where the ticket is before judging it." : "Few mistakes: you kept both rules in mind.",
    ],
  };
}

export default function Tickets({ seed, onFinish }: GameProps) {
  const trials = useMemo(() => ticketTrials(seed, COUNT), [seed]);
  const gaps = useMemo(() => [300], []);
  const { i, live, respond } = useTrialLoop({ count: COUNT, gaps, timeout: 2500, onEnd: (res) => onFinish(result(trials, res)) });
  const t = trials[i];
  useKeys((k) => {
    if (k === "q" || k === "Q" || k === "ArrowLeft") respond("L");
    if (k === "p" || k === "P" || k === "ArrowRight") respond("R");
  });
  const hint = i < HINT_TRIALS;
  return (
    <GameStage title="Tickets" left={`Ticket ${i + 1} of ${COUNT}`} progress={i / COUNT} status={hint ? "Top of the screen: is the number low (left) or high (right)? Bottom: does the shape have corners (right) or none (left)?" : "The reminders have gone. Where the ticket sits tells you what to judge."}>
      <div className="mx-auto grid max-w-sm grid-rows-2 overflow-hidden rounded-2xl border border-white/20 bg-white/5">
        {(["top", "bottom"] as const).map((half) => (
          <div key={half} className={`relative flex h-36 items-center justify-center ${half === "top" ? "border-b border-dashed border-white/25" : ""}`}>
            {hint && (
              <span className={`absolute left-3 text-xs font-semibold text-white/60 ${half === "top" ? "top-2" : "bottom-2"}`}>
                {half === "top" ? "NUMBER: low ← → high" : "SHAPE: no corners ← → corners"}
              </span>
            )}
            {live && t.where === half && (
              <div className="flex items-center gap-5 rounded-xl bg-white px-7 py-2 shadow-lg" role="img" aria-label={`Ticket: number ${t.number}, ${t.shape}, in the ${half} half`}>
                <span className="text-4xl font-extrabold text-slate-800">{t.number}</span>
                <Shape shape={t.shape} />
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-5 flex justify-center gap-3">
        <StageButton onClick={() => respond("L")} label="Left answer">
          ← Low / no corners <Key>Q</Key>
        </StageButton>
        <StageButton onClick={() => respond("R")} label="Right answer">
          High / corners → <Key>P</Key>
        </StageButton>
      </div>
    </GameStage>
  );
}
