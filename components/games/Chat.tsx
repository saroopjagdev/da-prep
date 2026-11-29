"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameStage, StageButton } from "@/components/games/stage";
import type { GameProps, GameResult } from "@/components/games/types";
import { CHAT_SKILLS, GROUP_EXERCISE, TEAMCHAT, chatMax, chatScore, orderedOptions, type ChatScenario } from "@/lib/games/chat";

type Bubble = { who: string; text: string; me?: boolean };

function result(s: ChatScenario, picks: number[]): GameResult {
  const got = chatScore(s, picks);
  const max = chatMax(s);
  const share = (k: (typeof CHAT_SKILLS)[number]) => (max[k] ? got[k] / max[k] : 0);
  const word = (x: number) => (x >= 0.75 ? "strong" : x >= 0.5 ? "solid" : "room to grow");
  const best = [...CHAT_SKILLS].sort((a, b) => share(b) - share(a))[0];
  const low = [...CHAT_SKILLS].sort((a, b) => share(a) - share(b))[0];
  return {
    headline: `Strongest: ${best.toLowerCase()}`,
    stats: CHAT_SKILLS.map((k) => ({ label: k, value: `${got[k]} of ${max[k]} (${word(share(k))})` })),
    reading: [
      share(best) === share(low) ? "Your choices were balanced across all four behaviours." : `${best} was your strongest behaviour and ${low.toLowerCase()} the one with most room to grow.`,
      ...s.turns.map((t, i) => `Turn ${i + 1}: ${t.options[picks[i]]?.note ?? ""}`),
    ],
  };
}

/** Plays one scenario and hands back which option was chosen on each turn. Used by the games and by mock employer processes. */
export function ScenarioPlayer({ s, seed, onDone }: { s: ChatScenario; seed: number; onDone: (picks: number[]) => void }) {
  const [turn, setTurn] = useState(0);
  const [log, setLog] = useState<Bubble[]>(() => s.turns[0].messages.map((m) => ({ ...m })));
  const [picks, setPicks] = useState<number[]>([]);
  const [waiting, setWaiting] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const options = useMemo(() => orderedOptions(s.turns[turn], seed, turn), [s, seed, turn]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [log]);

  function choose(i: number) {
    if (waiting) return;
    const o = options[i];
    const idx = s.turns[turn].options.indexOf(o);
    const nextPicks = [...picks, idx];
    setPicks(nextPicks);
    setWaiting(true);
    setLog((l) => [...l, { who: s.you, text: o.text, me: true }, { ...o.reply }]);
    window.setTimeout(() => {
      if (turn + 1 >= s.turns.length) return onDone(nextPicks);
      setLog((l) => [...l, ...s.turns[turn + 1].messages.map((m) => ({ ...m }))]);
      setTurn(turn + 1);
      setWaiting(false);
    }, 1100);
  }

  return (
    <GameStage title={s.title} left={`Turn ${turn + 1} of ${s.turns.length}`} progress={turn / s.turns.length} status={waiting ? "…" : "Choose what you would honestly say or send."}>
      <div className="space-y-4">
        <p className="rounded-xl bg-white/10 p-3 text-sm text-white/85">{s.setting}</p>
        <div className="max-h-72 space-y-2 overflow-y-auto rounded-xl bg-black/20 p-3" aria-live="polite" aria-label="Conversation">
          {log.map((b, i) => (
            <div key={i} className={`flex ${b.me ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${b.me ? "bg-brand-500 text-white" : "bg-white text-slate-800"}`}>
                <p className={`text-xs font-semibold ${b.me ? "text-white/80" : "text-slate-500"}`}>{b.who}</p>
                <p>{b.text}</p>
              </div>
            </div>
          ))}
          <div ref={end} />
        </div>
        <div className="grid gap-2">
          {options.map((o, i) => (
            <StageButton key={o.text} onClick={() => choose(i)} disabled={waiting}>
              <span className="block text-left text-sm font-medium leading-snug">{o.text}</span>
            </StageButton>
          ))}
        </div>
      </div>
    </GameStage>
  );
}

const Scenario = ({ s, seed, onFinish }: { s: ChatScenario; seed: number; onFinish: GameProps["onFinish"] }) => <ScenarioPlayer s={s} seed={seed} onDone={(picks) => onFinish(result(s, picks))} />;

/** Group exercise practice: a scripted group task where you choose what to say. */
export const GroupExercise = ({ seed, onFinish }: GameProps) => <Scenario s={GROUP_EXERCISE} seed={seed} onFinish={onFinish} />;
/** HireVue-style TeamChat: a workplace chat with a limited set of replies at each turn. */
export const TeamChat = ({ seed, onFinish }: GameProps) => <Scenario s={TEAMCHAT} seed={seed} onFinish={onFinish} />;
