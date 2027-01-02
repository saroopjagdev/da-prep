"use client";

import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import RequireAccount from "@/components/RequireAccount";
import GamePlayer from "@/components/games/GamePlayer";
import type { Game } from "@/lib/games/catalog";
import { canGuestPlay, readGuestPlayed } from "@/lib/guestGames";

/**
 * The body of a game page. Signed-in people (and local development, where accounts are off) get the game as before. Someone
 * without an account gets one free go at it, so a person who searched for the practice can try it at once, and is then asked to
 * make an account under their result. Once the go has been used, the sign-up card is shown instead.
 *
 * Starting the round marks the go as used; `started` keeps the game on screen after that, so it is not swapped for the sign-up
 * card half way through. `about` is the page's description of the game with its heading, shown
 * while waiting and on the sign-up card; `details` is the same text without the heading, shown under a game being played.
 */
export default function GuestTry({ game, about, details }: { game: Game; about: React.ReactNode; details: React.ReactNode }) {
  const { enabled, ready, user } = useAuth();
  // Set when this visitor starts their go: the go is then marked as used, and this keeps the game on screen until they leave.
  const [started, setStarted] = useState(false);
  const signedOut = enabled && ready && !user;
  // Only read once accounts have loaded, which is after the page is on screen, so the server and browser never disagree.
  const mode = !signedOut ? "wait" : started || canGuestPlay(readGuestPlayed(), game.id) ? "guest" : "used";

  if (!enabled || user) {
    return (
      <>
        <h1 className="page-title">{game.name}</h1>
        <GamePlayer game={game} />
      </>
    );
  }
  if (!ready || mode === "wait") return <div aria-busy="true">{about}</div>;
  if (mode === "guest") {
    return (
      <div className="space-y-8">
        <div className="space-y-3">
          <h1 className="page-title">{game.name}</h1>
          <p className="text-sm text-muted">Have a go, no account needed. You get one free round of each of up to three games.</p>
          <GamePlayer game={game} guest onGuestStart={() => setStarted(true)} />
        </div>
        {details}
      </div>
    );
  }
  return (
    <RequireAccount heading="h2" what={`play ${game.name} again`} preview={about} note="You have had your free go at this one.">
      {null}
    </RequireAccount>
  );
}
