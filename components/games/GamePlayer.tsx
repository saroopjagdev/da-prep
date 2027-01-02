"use client";

import Link from "next/link";
import { useState } from "react";
import PracticeLimitCard from "@/components/PracticeLimitCard";
import { useUsage } from "@/components/useUsage";
import Balloon from "@/components/games/Balloon";
import Cards from "@/components/games/Cards";
import { DigitSpan, Sequence } from "@/components/games/Spans";
import { Flashback, Keypress, Stroop } from "@/components/games/Speed";
import { GroupExercise, TeamChat } from "@/components/games/Chat";
import Portrait from "@/components/games/Portrait";
import { Disconumbers, DigitChallenge, GridChallenge, Numerosity } from "@/components/games/Cognitive";
import { EMotions, Faces } from "@/components/games/Faces";
import { Motion, Pathfinder, Puzzlepicture, Shapedance, Singularity } from "@/components/games/Puzzles";
import { Balance, Order, TokenSearch } from "@/components/games/Reasoning";
import Effort from "@/components/games/Effort";
import { Arrows, Direction } from "@/components/games/Flanker";
import Lengths from "@/components/games/Lengths";
import Lock from "@/components/games/Lock";
import { MoneyShare, MoneyTrust } from "@/components/games/Money";
import Stop from "@/components/games/Stop";
import NightDay from "@/components/games/NightDay";
import Tickets from "@/components/games/Tickets";
import Tower from "@/components/games/Tower";
import FeedbackAsk from "@/components/FeedbackAsk";
import InviteStrip from "@/components/InviteStrip";
import type { GameComponent, GameResult } from "@/components/games/types";
import { GAMES, type Game } from "@/lib/games/catalog";
import { postJson } from "@/lib/api";
import { track } from "@/lib/funnel";
import { markGuestPlayed } from "@/lib/guestGames";
import { FREE_GAMES, FREE_INTERVIEWS, FREE_PRACTICE, FREE_REVIEWS, PRO_PLAN } from "@/lib/plans";

const COMPONENTS: Record<string, GameComponent> = {
  balloon: Balloon,
  cards: Cards,
  tower: Tower,
  "digit-span": DigitSpan,
  sequence: Sequence,
  flashback: Flashback,
  stop: Stop,
  keypress: Keypress,
  "money-exchange-1": MoneyTrust,
  "money-exchange-2": MoneyShare,
  stroop: Stroop,
  arrows: Arrows,
  direction: Direction,
  tickets: Tickets,
  "night-day": NightDay,
  security: Lock,
  "easy-or-hard": Effort,
  lengths: Lengths,
  numerosity: Numerosity,
  disconumbers: Disconumbers,
  portrait: Portrait,
  teamchat: TeamChat,
  "group-exercise": GroupExercise,
  "digit-challenge": DigitChallenge,
  "grid-challenge": GridChallenge,
  faces: Faces,
  "e-motions": EMotions,
  shapedance: Shapedance,
  pathfinder: Pathfinder,
  puzzlepicture: Puzzlepicture,
  singularity: Singularity,
  motion: Motion,
  order: Order,
  "token-search": TokenSearch,
  balance: Balance,
};

type Phase = { name: "intro" } | { name: "play"; seed: number } | { name: "done"; result: GameResult };

/**
 * One game from start to finish: how it works, the game itself, then your numbers and what to try next.
 * `guest` is someone without an account on their one free go (lib/guestGames.ts): nothing is sent to the server, and under their
 * result they are asked to make an account, not offered a replay.
 */
export default function GamePlayer({ game, guest = false, onGuestStart }: { game: Game; guest?: boolean; /** Told when a guest starts their go. */ onGuestStart?: () => void }) {
  const [phase, setPhase] = useState<Phase>({ name: "intro" });
  const usage = useUsage();
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [error, setError] = useState("");
  const Play = COMPONENTS[game.id];
  if (!Play) return null;
  const others = GAMES.filter((g) => g.id !== game.id).slice(0, 4);

  /** Every round, first or replay, is counted on the account by the server before it starts, so it cannot be reset from the browser. */
  async function begin() {
    setError("");
    setBusy(true);
    try {
      if (guest) {
        onGuestStart?.();
        markGuestPlayed(game.id);
        track("guest_game_start", { label: game.id });
      } else {
        await postJson("/api/games/start");
        track("game_start");
      }
      setPhase({ name: "play", seed: Date.now() % 1_000_000_000 });
    } catch (e) {
      if ((e as { status?: number }).status === 402) setBlocked(true);
      else setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (blocked) {
    return <PracticeLimitCard limit={usage?.games?.limit ?? 1} noun="game round" body="Pro gives unlimited practice games, unlimited practice tests and AI mock interviews, and every firm mock process." />;
  }

  if (phase.name === "play") {
    return (
      <div className="space-y-3">
        <div className="game-dark">
          <Play
            seed={phase.seed}
            onFinish={(result) => {
              if (guest) track("guest_game_complete", { label: game.id });
              else track("game_complete");
              setPhase({ name: "done", result });
            }}
          />
        </div>
      </div>
    );
  }

  if (phase.name === "done" && guest) {
    const { result } = phase;
    return (
      <div className="space-y-5">
        <section className="card space-y-3 p-5" aria-label="Your result">
          <h2 className="section-title">{result.headline}</h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            {result.stats.map((s) => (
              <div key={s.label} className="rounded-xl bg-brand-50 p-3">
                <dt className="text-xs uppercase tracking-wide text-muted">{s.label}</dt>
                <dd className="text-lg font-bold tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {result.reading.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <p className="text-sm text-muted">
            {game.kind === "traits"
              ? "This style of task has no right or wrong answers: employers look at your pattern of choices, not a pass mark."
              : "Employers do not publish pass marks for tasks like this, so use your numbers to compare your own attempts."}
          </p>
        </section>
        <section className="card space-y-3 border-brand-600 p-5" aria-label="Create a free account to play again">
          <h2 className="card-title">That was your free go. Want another?</h2>
          <p className="text-sm">
            Create a free account to play again and keep practising: an email and a password, no card. You also get {FREE_PRACTICE} free practice test, {FREE_REVIEWS} CV and
            statement review and {FREE_INTERVIEWS} AI mock interview, marked against published behaviours, and your tracker saved across devices.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href={`/login?mode=signup&next=${encodeURIComponent(`/games/${game.id}`)}`}
              className="btn btn-primary"
              onClick={() => track("guest_game_signup_click", { label: game.id })}
            >
              Create a free account
            </Link>
            <Link href="/pricing" className="btn btn-secondary">
              See Pro
            </Link>
          </div>
          <p className="text-xs text-muted">
            A free account includes {FREE_GAMES} game {FREE_GAMES === 1 ? "round" : "rounds"}. Pro ({PRO_PLAN.price}) adds unlimited practice games, practice tests and AI mock interviews. You must be 16 or over.
          </p>
        </section>
      </div>
    );
  }

  if (phase.name === "done") {
    const { result } = phase;
    return (
      <div className="space-y-5">
        <section className="card space-y-3 p-5" aria-label="Your result">
          <h2 className="section-title">{result.headline}</h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            {result.stats.map((s) => (
              <div key={s.label} className="rounded-xl bg-brand-50 p-3">
                <dt className="text-xs uppercase tracking-wide text-muted">{s.label}</dt>
                <dd className="text-lg font-bold tabular-nums">{s.value}</dd>
              </div>
            ))}
          </dl>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {result.reading.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <p className="text-sm text-muted">
            {game.kind === "traits"
              ? "This style of task has no right or wrong answers: employers look at your pattern of choices, not a pass mark."
              : "Employers do not publish pass marks for tasks like this, so use your numbers to compare your own attempts."}
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary" onClick={begin} disabled={busy}>
              {busy ? "Starting…" : "Play again"}
            </button>
            <Link href="/games" className="btn btn-secondary">
              All games
            </Link>
          </div>
        </section>
        <FeedbackAsk />
        <InviteStrip placement="game" />

        <section className="space-y-2" aria-label="Try another game">
          <h2 className="card-title">Try another</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {others.map((g) => (
              <li key={g.id}>
                <Link href={g.href ?? `/games/${g.id}`} className="card block p-3 hover:ring-2 hover:ring-brand-500">
                  <span className="font-semibold">{g.name}</span>
                  <span className="block text-sm text-muted">{g.tagline}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="card space-y-2 border-brand-600 p-5" aria-label="Get marked feedback">
          <h2 className="card-title">Want feedback on how you answer, not just how you play?</h2>
          <p className="text-sm text-muted">
            Games are one part of an application. Your first AI mock interview is free, marked against published behaviours with what to fix.{usage?.plan === "pro" ? "" : " Pro gives unlimited mock interviews and every firm mock process."}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/interview" className="btn btn-primary">
              Try a mock interview
            </Link>
            {usage?.plan !== "pro" && (
              <Link href="/pricing" className="btn btn-secondary">
                See Pro
              </Link>
            )}
          </div>
        </section>
      </div>
    );
  }

  return (
    <section className="card space-y-4 p-5" aria-label={`${game.name}: how it works`}>
      <p>{game.about}</p>
      <div>
        <h2 className="card-title">How to play</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {game.how.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      </div>
      <p className="text-sm text-muted">About {game.minutes} minutes. Use a laptop or tablet if you can, in a quiet place. {game.kind === "traits" ? "There are no right or wrong answers." : "Work quickly but carefully."}</p>
      <button
        type="button"
        className="btn btn-primary"
        onClick={begin}
        disabled={busy}
      >
        {busy ? "Starting…" : "Start"}
      </button>
      {error && (
        <p role="alert" className="text-sm text-coral-600">
          {error}
        </p>
      )}
    </section>
  );
}
