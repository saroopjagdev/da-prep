import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/server/funnel", () => ({ countServer: vi.fn(async () => {}) }));

import { CODE_ALPHABET, REFERRAL, cleanCode, codeFromBytes, codeFromSearch, inviteLink, referralExtra } from "@/lib/referrals";
import { claim, extraAllowance, markQualified } from "@/lib/server/referrals";
import { countServer } from "@/lib/server/funnel";

type Call = { table: string; ops: [string, unknown[]][] };

/** A stand-in for the database: every query is recorded, and `answer` says what it returns. */
function fakeDb(answer: (c: Call) => { data?: unknown; count?: number; error?: { code?: string } | null }) {
  const calls: Call[] = [];
  const db = {
    from(table: string) {
      const call: Call = { table, ops: [] };
      calls.push(call);
      const b: Record<string, unknown> = {};
      const chain = (op: string) => (...args: unknown[]) => {
        call.ops.push([op, args]);
        return b;
      };
      for (const op of ["select", "insert", "update", "eq", "not", "is"]) b[op] = chain(op);
      b.maybeSingle = () => Promise.resolve({ error: null, ...answer(call) });
      b.then = (res: (v: unknown) => unknown) => Promise.resolve({ error: null, ...answer(call) }).then(res);
      return b;
    },
  };
  return { db: db as never, calls };
}

describe("codes", () => {
  it("makes a code of the right length from the safe alphabet, and never uses look-alike characters", () => {
    const code = codeFromBytes(Array.from({ length: 8 }, (_, i) => i * 37));
    expect(code).toHaveLength(REFERRAL.codeLength);
    expect([...code].every((c) => CODE_ALPHABET.includes(c))).toBe(true);
    for (const bad of ["0", "1", "I", "L", "O"]) expect(CODE_ALPHABET).not.toContain(bad);
  });
  it("tidies a typed or linked code, and refuses anything that cannot be one", () => {
    expect(cleanCode(" abcd-2345 ")).toBe("ABCD2345");
    expect(cleanCode("ABCD234")).toBeNull();
    expect(cleanCode("ABCD23456")).toBeNull();
    expect(cleanCode("ABCD234O")).toBeNull(); // O is not in the alphabet
    expect(cleanCode(null)).toBeNull();
    expect(cleanCode(12345678)).toBeNull();
  });
  it("reads a code from a link and builds the link to share", () => {
    expect(codeFromSearch("?ref=abcd2345&utm_source=x")).toBe("ABCD2345");
    expect(codeFromSearch("?ref=nope")).toBeNull();
    expect(codeFromSearch("")).toBeNull();
    expect(inviteLink("https://www.level6.uk", "ABCD2345")).toBe("https://www.level6.uk/?ref=ABCD2345&utm_source=share&utm_campaign=invite");
  });
});

describe("the reward", () => {
  it("gives a friend one for joining, and an inviter one for each friend who used something, up to five", () => {
    expect(referralExtra({ referred: false, qualifiedFriends: 0 })).toBe(0);
    expect(referralExtra({ referred: true, qualifiedFriends: 0 })).toBe(1);
    expect(referralExtra({ referred: false, qualifiedFriends: 3 })).toBe(3);
    expect(referralExtra({ referred: true, qualifiedFriends: 2 })).toBe(3);
    expect(referralExtra({ referred: false, qualifiedFriends: 50 })).toBe(5);
    expect(referralExtra({ referred: false, qualifiedFriends: -4 })).toBe(0);
  });
  it("adds it up from the database counts, and gives nothing if the database fails", async () => {
    const { db } = fakeDb((c) => {
      const byReferred = c.ops.some(([op, a]) => op === "eq" && (a as string[])[0] === "referred_id");
      const qualified = c.ops.some(([op]) => op === "not");
      return { count: byReferred ? 1 : qualified ? 2 : 3 };
    });
    expect(await extraAllowance(db, "u1")).toBe(3);
    const broken = { from: () => { throw new Error("down"); } } as never;
    expect(await extraAllowance(broken, "u1")).toBe(0);
  });
});

describe("claiming an invite", () => {
  const now = new Date("2026-12-01T12:00:00Z");
  const fresh = { id: "new", created_at: "2026-11-30T12:00:00Z", email_confirmed_at: "2026-11-30T12:01:00Z" };
  const owner = (userId: string | null) => fakeDb((c) => (c.table === "referral_codes" ? { data: userId ? { user_id: userId } : null } : { error: null }));

  it("records a new account that joins with a real code", async () => {
    const { db, calls } = owner("friend");
    expect(await claim(db, fresh, "abcd2345", now)).toEqual({ ok: true });
    const insert = calls.find((c) => c.table === "referrals")!.ops.find(([op]) => op === "insert")![1][0];
    expect(insert).toEqual({ referred_id: "new", referrer_id: "friend" });
    expect(countServer).toHaveBeenCalledWith("referral_joined");
  });
  it("refuses a malformed code, an unknown code and an account's own code", async () => {
    expect(await claim(owner("friend").db, fresh, "nope", now)).toEqual({ ok: false, reason: "bad-code" });
    expect(await claim(owner(null).db, fresh, "ABCD2345", now)).toEqual({ ok: false, reason: "unknown-code" });
    expect(await claim(owner("new").db, fresh, "ABCD2345", now)).toEqual({ ok: false, reason: "own-code" });
  });
  it("refuses an account whose email address is not confirmed", async () => {
    const unconfirmed = { id: "new", created_at: "2026-11-30T12:00:00Z", email_confirmed_at: null };
    expect(await claim(owner("friend").db, unconfirmed, "ABCD2345", now)).toEqual({ ok: false, reason: "not-confirmed" });
  });
  it("refuses an account that is not new, so a link cannot be added to an old account", async () => {
    const old = { id: "old", created_at: "2026-11-01T12:00:00Z", email_confirmed_at: "2026-11-01T12:01:00Z" };
    expect(await claim(owner("friend").db, old, "ABCD2345", now)).toEqual({ ok: false, reason: "not-new" });
    expect(await claim(owner("friend").db, { id: "x", email_confirmed_at: "2026-11-30T12:01:00Z" }, "ABCD2345", now)).toEqual({ ok: false, reason: "not-new" });
  });
  it("lets an account be invited only once", async () => {
    const dup = fakeDb((c) => (c.table === "referral_codes" ? { data: { user_id: "friend" } } : { error: { code: "23505" } }));
    expect(await claim(dup.db, fresh, "ABCD2345", now)).toEqual({ ok: false, reason: "already" });
  });
});

describe("counting a use for the inviter", () => {
  it("marks the invite as qualified only the first time, and records it", async () => {
    vi.mocked(countServer).mockClear();
    const first = fakeDb(() => ({ data: [{ referred_id: "u" }] }));
    await markQualified(first.db, "u");
    expect(countServer).toHaveBeenCalledWith("referral_qualified");
    vi.mocked(countServer).mockClear();
    const again = fakeDb(() => ({ data: [] }));
    await markQualified(again.db, "u");
    expect(countServer).not.toHaveBeenCalled();
  });
  it("never throws, so a failed reward cannot fail a real use", async () => {
    const broken = { from: () => { throw new Error("down"); } } as never;
    await expect(markQualified(broken, "u")).resolves.toBeUndefined();
  });
});
