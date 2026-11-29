"use client";

import { useMemo, useRef, useState } from "react";
import { GameStage } from "@/components/games/stage";
import type { GameProps } from "@/components/games/types";
import { TRAITS, portraitItems, portraitScore } from "@/lib/games/portrait";

/** HireVue-style Portrait: twenty forced choices, "I am more like someone who…". */
export default function Portrait({ seed, onFinish }: GameProps) {
  const items = useMemo(() => portraitItems(seed), [seed]);
  const [i, setI] = useState(0);
  const picks = useRef<("a" | "b")[]>([]);

  function pick(side: "a" | "b") {
    picks.current.push(side);
    if (picks.current.length >= items.length) {
      const s = portraitScore(items, picks.current);
      const sorted = [...TRAITS].sort((x, y) => s[y] - s[x]);
      onFinish({
        headline: `You leaned most towards ${sorted[0].toLowerCase()} and ${sorted[1].toLowerCase()}`,
        stats: TRAITS.map((t) => ({ label: t, value: `${Math.round(s[t] * 100)}% of the time` })),
        reading: [
          `Each choice set one trait against another, so this shows which traits you favoured relative to the others (${sorted[0]} highest, ${sorted[4]} lowest), not how much of any trait you have.`,
          "Employers using forced-choice tools compare the pattern with the role. There is no best profile, and a low share for a trait here does not mean you lack it.",
        ],
      });
      return;
    }
    setI(picks.current.length);
  }

  const it = items[i];
  return (
    <GameStage title="Portrait" left={`Pair ${i + 1} of ${items.length}`} progress={i / items.length} status="Pick the one that is more like you. You cannot pick both.">
      <div className="mx-auto max-w-lg space-y-4">
        <p className="text-center text-lg font-semibold">I am more like someone who…</p>
        {(["a", "b"] as const).map((side) => (
          <button key={side} type="button" onClick={() => pick(side)} className="w-full rounded-2xl bg-white/10 px-5 py-5 text-center text-base font-medium text-white ring-1 ring-white/25 transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white">
            {it[side].text}
          </button>
        ))}
      </div>
    </GameStage>
  );
}
