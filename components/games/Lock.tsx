"use client";

import { useEffect, useRef, useState } from "react";
import { GameStage, Key, StageButton, useKeys } from "@/components/games/stage";
import type { GameProps, GameResult } from "@/components/games/types";
import { LOCK, lockError, lockSpec, lockTrend, segmentAt } from "@/lib/games/tasks";

const SIZE = 240;
const C = SIZE / 2;
const R = 100;

const polar = (deg: number, r: number) => [C + r * Math.sin((deg * Math.PI) / 180), C - r * Math.cos((deg * Math.PI) / 180)] as const;
function wedge(i: number, n: number) {
  const [x0, y0] = polar((i * 360) / n, R);
  const [x1, y1] = polar(((i + 1) * 360) / n, R);
  return `M${C} ${C} L${x0} ${y0} A${R} ${R} 0 0 1 ${x1} ${y1} Z`;
}
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/**
 * Four stages of four locks, each stage harder. It is not meant to be finished: it looks at how long you stay with a hard
 * task and how you adjust. A miss sends you back to the first lock of the stage you are on.
 */
export default function Lock({ seed, onFinish }: GameProps) {
  const [stage, setStage] = useState(0);
  const [round, setRound] = useState(0);
  const [angle, setAngle] = useState(0);
  const [note, setNote] = useState("");
  const [seconds, setSeconds] = useState(0);
  const angleRef = useRef(0);
  const begun = useRef(0);
  const turned = useRef(0);
  const run = useRef({ presses: 0, misses: 0, opened: 0, stagesCleared: 0, furthest: 0, errors: [] as number[], done: false });
  const spec = lockSpec(seed, stage, round);

  useEffect(() => {
    begun.current = performance.now();
    const id = window.setInterval(() => setSeconds(Math.floor((performance.now() - begun.current) / 1000)), 500);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    turned.current = performance.now();
    let raf = 0;
    const tick = () => {
      angleRef.current = (((performance.now() - turned.current) / 1000) * spec.speed) % 360;
      setAngle(angleRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stage, round, spec.speed]);

  function finish() {
    const r = run.current;
    if (r.done) return;
    r.done = true;
    const secs = Math.round((performance.now() - begun.current) / 1000);
    const trend = lockTrend(r.errors);
    const fs = Math.floor(r.furthest / LOCK.rounds);
    const fr = r.furthest % LOCK.rounds;
    const result: GameResult = {
      headline: r.stagesCleared >= LOCK.stages ? "Every stage cleared" : `${r.opened} lock${r.opened === 1 ? "" : "s"} opened in ${mmss(secs)}`,
      stats: [
        { label: "Time spent", value: mmss(secs) },
        { label: "Furthest point", value: `Stage ${fs + 1}, lock ${fr + 1}` },
        { label: "Stages cleared", value: `${r.stagesCleared} of ${LOCK.stages}` },
        { label: "Presses", value: `${r.presses} (${r.misses} missed)` },
        ...(trend ? [{ label: "How far off the middle you pressed", value: `${Math.round(trend.first)}° at the start, ${Math.round(trend.last)}° at the end` }] : []),
      ],
      reading: [
        "This task gets harder at every stage and is not designed to be finished. What it looks at is how long you stay with a hard task and how you adjust, not whether you complete it.",
        secs < 60 ? "You stopped within a minute. Employers using this kind of task look at how long candidates stay with it, so it is worth noticing whether you stopped because it was hard or because you had finished with it." : secs < 180 ? `You stayed with it for ${mmss(secs)}, through a task that kept getting harder.` : `You stayed with a hard, repetitive task for ${mmss(secs)}: a persistent pattern.`,
        trend ? (trend.last < trend.first * 0.8 ? "Your presses got closer to the middle of the number as you went: you adjusted your approach." : "Your timing did not change much as you went. A common adjustment is to watch the pointer enter the number and press a touch earlier, rather than reacting to it.") : "You made too few presses to see whether your timing changed.",
      ],
    };
    onFinish(result);
  }

  function press() {
    const r = run.current;
    if (r.done) return;
    r.presses++;
    const hit = segmentAt(angleRef.current, spec.segments) === spec.target;
    r.errors.push(lockError(angleRef.current, spec.target, spec.segments));
    if (hit) {
      r.opened++;
      if (round + 1 >= LOCK.rounds) {
        r.stagesCleared++;
        r.furthest = Math.max(r.furthest, Math.min(stage + 1, LOCK.stages - 1) * LOCK.rounds);
        if (stage + 1 >= LOCK.stages) return finish();
        setNote(`Stage ${stage + 1} cleared. The next one is harder.`);
        setStage(stage + 1);
        setRound(0);
      } else {
        r.furthest = Math.max(r.furthest, stage * LOCK.rounds + round + 1);
        setNote(`Lock ${round + 1} opened.`);
        setRound(round + 1);
      }
    } else {
      r.misses++;
      setNote(`Missed. Back to the first lock of stage ${stage + 1}.`);
      setRound(0);
    }
  }
  useKeys((k) => k === " " && press());

  const [px, py] = polar(angle, R + 6);
  const n = spec.segments;
  return (
    <GameStage
      title="Security"
      left={`Stage ${stage + 1} of ${LOCK.stages} · Lock ${round + 1} of ${LOCK.rounds}`}
      right={mmss(seconds)}
      progress={(stage * LOCK.rounds + round) / (LOCK.stages * LOCK.rounds)}
      status={note || "Stop the pointer on the highlighted number."}
    >
      <div className="grid place-items-center">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-72 w-72" role="img" aria-label={`A lock dial with ${n} numbers. The highlighted number is ${spec.target}.`}>
          <circle cx={C} cy={C} r={R + 8} fill="#0b1c2b" stroke="#ffffff33" strokeWidth="2" />
          {Array.from({ length: n }, (_, i) => (
            <path key={i} d={wedge(i, n)} fill={i === spec.target ? "#14b8a6" : i % 2 ? "#1f3b52" : "#274a66"} stroke="#0b1c2b" strokeWidth="1.5" />
          ))}
          {Array.from({ length: n }, (_, i) => {
            const [x, y] = polar(((i + 0.5) * 360) / n, R * (n > 12 ? 0.8 : 0.72));
            return (
              <text key={i} x={x} y={y + 4} textAnchor="middle" fontSize={n > 16 ? 11 : n > 12 ? 13 : 16} fontWeight="700" fill={i === spec.target ? "#04201d" : "#e2e8f0"}>
                {i}
              </text>
            );
          })}
          <circle cx={C} cy={C} r="14" fill="#0b1c2b" />
          <line x1={C} y1={C} x2={px} y2={py} stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" />
          <circle cx={px} cy={py} r="6" fill="#fbbf24" />
        </svg>
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        <StageButton kind="primary" onClick={press}>
          Stop <Key>Space</Key>
        </StageButton>
        <StageButton onClick={finish}>I&apos;m done</StageButton>
      </div>
    </GameStage>
  );
}
