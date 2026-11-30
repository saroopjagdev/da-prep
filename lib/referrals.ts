// Invite a friend. Safe for client and server: the rules and the wording only. The database side is lib/server/referrals.ts.
//
// How it works: every account has a short code. A friend who opens a link with that code and creates a new account gets one
// more of each free allowance straight away. The person who invited them gets one more of each when that friend has
// actually used something (a practice test, a mock interview, a review, a game round or a story draft), up to five friends.
// The reward is more of the same free tries, never money, and Pro members are not affected because they have no fixed allowance.

export const REFERRAL = {
  /** What a friend who joins from a link gets, of each free allowance, at once. */
  friendBonus: 1,
  /** What the inviter gets, of each free allowance, for each friend who has used something. */
  perFriend: 1,
  /** The most friends that count towards the inviter's reward. */
  maxFriends: 5,
  /** A link only counts for an account created within this many days, so it cannot be bolted onto an old account. */
  newAccountDays: 3,
  codeLength: 8,
} as const;

/**
 * The paid side, which turns on when a Stripe coupon is configured (STRIPE_REFERRAL_COUPON). The friend's first month of Pro is
 * half price. The person who invited them gets a month of Pro when that friend pays: Pro time for a free account or a Season
 * Pass, or a credit of one month's price for a monthly subscriber. Never cash. Paid rewards stop after maxRewards.
 */
export const REFERRAL_PAID = { friendPercentOff: 50, referrerDays: 30, maxRewards: 12 } as const;

/** No 0, 1, I, L or O, so a code read aloud or from a screenshot is not misread. */
export const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** A code from random bytes (one byte per character). The caller supplies the bytes, so this stays testable. */
export function codeFromBytes(bytes: ArrayLike<number>): string {
  let out = "";
  for (let i = 0; i < REFERRAL.codeLength; i++) out += CODE_ALPHABET[(bytes[i] ?? 0) % CODE_ALPHABET.length];
  return out;
}

/** Tidy what a person typed or a link carried into a code, or null when it cannot be one. */
export function cleanCode(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const c = v.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (c.length !== REFERRAL.codeLength) return null;
  return [...c].every((ch) => CODE_ALPHABET.includes(ch)) ? c : null;
}

/** The code in a URL's query string (?ref=ABCD2345), or null. */
export const codeFromSearch = (search: string): string | null => cleanCode(new URLSearchParams(search).get("ref"));

/** More of each free allowance from invites: one for being invited, plus one for each friend who has used something, up to the cap. */
export function referralExtra(s: { referred: boolean; qualifiedFriends: number }): number {
  return (s.referred ? REFERRAL.friendBonus : 0) + Math.min(Math.max(0, s.qualifiedFriends), REFERRAL.maxFriends) * REFERRAL.perFriend;
}

/** The link to share. Counted as the "share" source and "invite" campaign on the visit, so the funnel shows which invites work. */
export const inviteLink = (origin: string, code: string) => `${origin}/?ref=${code}&utm_source=share&utm_campaign=invite`;

/** The message that goes with the link when it is shared. The half-price month is the stronger line, so it leads when it is on. */
export const inviteText = (paid: boolean) =>
  paid
    ? `I'm using Level6 to prepare for degree apprenticeship applications: a tracker of who is open, practice tests and mock interviews. Join with my link and your first month of Pro is half price:`
    : "I'm using Level6 to prepare for degree apprenticeship applications: a tracker of who is open, practice tests and mock interviews. Join with my link and we both get extra free tries:";

export type ReferralSummary = {
  code: string;
  /** Friends who joined with this person's code. */
  joined: number;
  /** Of those, friends who have used something, so they count towards the reward. */
  qualified: number;
  /** Whether this person was themselves invited, so already got the friend bonus. */
  referred: boolean;
  /** How many more of each allowance invites have added in total. */
  extra: number;
  /** Whether friends who pay earn this person a month of Pro (the paid side is switched on). */
  paidOffer: boolean;
  /** Months of Pro this person has earned from friends who paid. */
  monthsEarned: number;
};
