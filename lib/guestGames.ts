// One free go at a practice game for someone without an account, so a person who searches for "Arctic Shores practice" can try
// it straight away and is then asked to make an account. Safe for client and server: the rules only, plus a small browser flag.
//
// Guest rounds run entirely in the browser and cost us nothing (no AI, no server call), so the limit is a conversion tactic and not
// protection: clearing site data or using a private window gives another go, which is fine. Signed-in people are counted by the
// server as before (app/api/games/start). The flag holds only the ids of the games tried, and is described on the privacy page.

export const GUEST_KEY = "l6:guest-games";
/** One go at each game, and at most this many different games, so the games index cannot be used as a free arcade. */
export const GUEST_MAX_GAMES = 3;

/** The game ids in a stored value, or none when it is missing or damaged. */
export function parseGuest(raw: string | null): string[] {
  try {
    const v = JSON.parse(raw ?? "null") as unknown;
    if (!Array.isArray(v)) return [];
    return [...new Set(v.filter((x): x is string => typeof x === "string" && /^[a-z0-9-]{1,40}$/.test(x)))].slice(0, GUEST_MAX_GAMES);
  } catch {
    return [];
  }
}

/** Whether a guest who has already tried `played` may have a go at `id`. */
export const canGuestPlay = (played: string[], id: string): boolean => !played.includes(id) && played.length < GUEST_MAX_GAMES;

/** The next stored list once `id` has been started. */
export const withPlayed = (played: string[], id: string): string[] => (played.includes(id) ? played : [...played, id].slice(0, GUEST_MAX_GAMES));

export function readGuestPlayed(): string[] {
  try {
    return parseGuest(localStorage.getItem(GUEST_KEY));
  } catch {
    return [];
  }
}

export function markGuestPlayed(id: string) {
  try {
    localStorage.setItem(GUEST_KEY, JSON.stringify(withPlayed(readGuestPlayed(), id)));
  } catch {
    /* storage blocked: this visitor simply gets another go */
  }
}
