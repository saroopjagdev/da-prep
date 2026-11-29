"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameStage } from "@/components/games/stage";
import type { GameProps, GameResult } from "@/components/games/types";
import { BASIC_LABELS, FACE_LABELS, FACE_SETTINGS, HAIR_COLOURS, SKIN_TONES, emotionTrials, faceScore, faceTrials, type FaceLabel, type FaceParams, type FaceTrial } from "@/lib/games/faces";

/** A drawn face from a handful of expression settings. Not a photograph: close emotions are meant to need the situation. */
export function FaceArt({ p, skin, hair, size = 200 }: { p: FaceParams; skin: number; hair: number; size?: number }) {
  const browY = 54 - p.lift * 9;
  const tiltPx = p.tilt * 9;
  const rightLift = p.skew * 9;
  const mouthY = 114;
  const ctrl = mouthY - p.curve * 24;
  const mouth =
    p.open > 0.3 ? (
      <ellipse cx="80" cy={mouthY + 2} rx={11 + p.open * 5} ry={4 + p.open * 12 + Math.max(0, p.curve) * 4} fill="#5b1d12" />
    ) : (
      <path d={`M56 ${mouthY} Q80 ${ctrl} 104 ${mouthY}`} fill="none" stroke="#5b1d12" strokeWidth="4.5" strokeLinecap="round" />
    );
  return (
    <svg viewBox="0 0 160 160" width={size} height={size} role="img" aria-label="A drawn face" className="mx-auto">
      <path d="M22 70 Q20 18 80 16 Q140 18 138 70 Q130 38 80 36 Q30 38 22 70Z" fill={HAIR_COLOURS[hair]} />
      <ellipse cx="80" cy="84" rx="56" ry="64" fill={SKIN_TONES[skin]} />
      <path d="M22 70 Q20 18 80 16 Q140 18 138 70 Q130 42 80 40 Q30 42 22 70Z" fill={HAIR_COLOURS[hair]} />
      <line x1="34" y1={browY - tiltPx} x2="64" y2={browY + tiltPx} stroke="#3b2a1c" strokeWidth="5" strokeLinecap="round" />
      <line x1="96" y1={browY + tiltPx - rightLift} x2="126" y2={browY - tiltPx - rightLift} stroke="#3b2a1c" strokeWidth="5" strokeLinecap="round" />
      {[50, 110].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="76" rx="12" ry={Math.max(2.5, 9 * p.eye)} fill="#fff" stroke="#3b2a1c" strokeWidth="1.5" />
          <circle cx={x} cy="76" r={Math.min(5, 3 + p.eye * 1.5)} fill="#2b1d12" />
        </g>
      ))}
      {p.tear && <path d="M44 92 q4 10 0 14 q-6 -4 0 -14z" fill="#7dd3fc" />}
      {p.wrinkle && (
        <>
          <path d="M72 70 q8 4 16 0" fill="none" stroke="#3b2a1c" strokeWidth="2" opacity="0.55" />
          <path d="M70 66 q10 4 20 0" fill="none" stroke="#3b2a1c" strokeWidth="2" opacity="0.4" />
        </>
      )}
      <path d="M80 82 q-5 14 0 18 q5 -2 7 -3" fill="none" stroke="#3b2a1c" strokeWidth="2" opacity="0.5" />
      <g transform={p.skew ? `rotate(${p.skew * 7} 80 ${mouthY})` : undefined}>{mouth}</g>
    </svg>
  );
}

function FaceQuiz({ trials, labels, title, onFinish, blurb, result }: { trials: FaceTrial[]; labels: readonly FaceLabel[]; title: string; onFinish: GameProps["onFinish"]; blurb: string; result: (answers: (FaceLabel | null)[]) => GameResult }) {
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(trials[0].seconds);
  const answers = useRef<(FaceLabel | null)[]>([]);
  const started = useRef(0);
  const t = trials[i];

  function settle(a: FaceLabel | null) {
    answers.current.push(a);
    if (answers.current.length >= trials.length) onFinish(result(answers.current));
    else setI(answers.current.length);
  }

  useEffect(() => {
    started.current = performance.now();
    const limit = trials[i].seconds;
    const id = window.setInterval(() => {
      const remaining = limit - (performance.now() - started.current) / 1000;
      setLeft(Math.max(0, Math.ceil(remaining)));
      if (remaining <= 0 && answers.current.length === i) {
        window.clearInterval(id);
        settle(null);
      }
    }, 250);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);

  return (
    <GameStage title={title} left={`Face ${i + 1} of ${trials.length}`} right={`${left}s`} progress={i / trials.length} status={blurb}>
      <div className="space-y-4">
        <div className="rounded-2xl bg-white/95 py-3">
          <FaceArt p={FACE_SETTINGS[t.label]} skin={t.skin} hair={t.hair} size={170} />
        </div>
        {t.story && <p className="mx-auto max-w-md rounded-xl bg-white/10 p-3 text-center text-sm text-white/90">{t.story}</p>}
        <div className={`grid gap-2 ${labels.length > 6 ? "grid-cols-2 sm:grid-cols-5" : "grid-cols-2 sm:grid-cols-3"}`}>
          {labels.map((l) => (
            <button key={l} type="button" onClick={() => settle(l)} className="rounded-xl bg-white/10 py-2.5 text-sm font-semibold text-white ring-1 ring-white/25 hover:bg-white/20">
              {l}
            </button>
          ))}
        </div>
      </div>
    </GameStage>
  );
}

/** pymetrics-style Faces: ten emotion words, some faces alone and some with a short situation. */
export function Faces({ seed, onFinish }: GameProps) {
  const trials = useMemo(() => faceTrials(seed), [seed]);
  return (
    <FaceQuiz
      title="Faces"
      trials={trials}
      labels={FACE_LABELS}
      onFinish={onFinish}
      blurb="Which emotion is it? Where there is a situation, it tells you more than the face."
      result={(answers) => {
        const s = faceScore(trials, answers);
        return {
          headline: `${s.correct} of ${s.total} right`,
          stats: [
            { label: "Right overall", value: `${s.correct} of ${s.total}` },
            { label: "Faces alone", value: `${s.aloneCorrect} of ${s.aloneTotal}` },
            { label: "Faces with a situation", value: `${s.storyCorrect} of ${s.storyTotal}` },
            { label: "Ran out of time", value: String(s.unanswered) },
          ],
          reading: [
            s.storyCorrect > s.aloneCorrect ? "You did better when there was a situation to go on: you used the context as well as the face." : "Context did not add much for you: you read the faces well alone, or the situations were not used.",
            "Our faces are drawn, not photographs, so the close pairs (anger and determination, fear and surprise) are harder than they would be in a real test. Use the situation.",
          ],
        };
      }}
    />
  );
}

/** HireVue-style E-motions: six basic emotions in a series of faces. */
export function EMotions({ seed, onFinish }: GameProps) {
  const trials = useMemo(() => emotionTrials(seed), [seed]);
  return (
    <FaceQuiz
      title="E-motions"
      trials={trials}
      labels={BASIC_LABELS}
      onFinish={onFinish}
      blurb="Pick the emotion the face is showing."
      result={(answers) => {
        const s = faceScore(trials, answers);
        const missed = BASIC_LABELS.map((l) => ({ l, n: trials.filter((t, k) => t.label === l && answers[k] !== l).length })).sort((a, b) => b.n - a.n)[0];
        return {
          headline: `${s.correct} of ${s.total} right`,
          stats: [
            { label: "Right", value: `${s.correct} of ${s.total}` },
            { label: "Ran out of time", value: String(s.unanswered) },
            { label: "Most often missed", value: missed.n ? missed.l : "none" },
          ],
          reading: [missed.n ? `You missed ${missed.l.toLowerCase()} most often: it is worth looking at the brows and mouth together.` : "You recognised every emotion.", "Our faces are drawn, not the pictures and videos used in the real game."],
        };
      }}
    />
  );
}
