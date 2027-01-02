import { describe, expect, it } from "vitest";
import { GUEST_MAX_GAMES, canGuestPlay, parseGuest, withPlayed } from "@/lib/guestGames";
import { isFunnelEvent } from "@/lib/funnel";

describe("one free go at a game without an account", () => {
  it("lets a new visitor play any game once", () => {
    expect(canGuestPlay([], "balloon")).toBe(true);
  });

  it("does not give a second go at the same game", () => {
    expect(canGuestPlay(["balloon"], "balloon")).toBe(false);
  });

  it("lets them try a different game, up to the cap, then asks for an account", () => {
    let played: string[] = [];
    for (const id of ["balloon", "cards", "tower"]) {
      expect(canGuestPlay(played, id)).toBe(true);
      played = withPlayed(played, id);
    }
    expect(played).toHaveLength(GUEST_MAX_GAMES);
    expect(canGuestPlay(played, "stroop")).toBe(false);
  });

  it("does not record the same game twice", () => {
    expect(withPlayed(["balloon"], "balloon")).toEqual(["balloon"]);
  });

  it("reads a stored list safely, ignoring anything that is not a short game id", () => {
    expect(parseGuest(null)).toEqual([]);
    expect(parseGuest("not json")).toEqual([]);
    expect(parseGuest('{"a":1}')).toEqual([]);
    expect(parseGuest('["balloon","balloon","<script>",7,"cards"]')).toEqual(["balloon", "cards"]);
    expect(parseGuest(JSON.stringify(["a", "b", "c", "d", "e"]))).toHaveLength(GUEST_MAX_GAMES);
  });

  it("counts guest rounds in the funnel", () => {
    for (const e of ["guest_game_start", "guest_game_complete", "guest_game_signup_click"]) expect(isFunnelEvent(e)).toBe(true);
  });
});
