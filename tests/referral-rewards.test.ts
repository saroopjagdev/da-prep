import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/server/funnel", () => ({ countServer: vi.fn(async () => {}) }));

import { PRO_PLAN } from "@/lib/plans";
import { REFERRAL_PAID } from "@/lib/referrals";
import { CLAWBACK_DAYS, LIVE_REFERRAL_COUPON, friendCoupon, paidOfferOn, referralCoupon, reverseReward, rewardReferrer } from "@/lib/server/referral-rewards";
import { countServer } from "@/lib/server/funnel";

type Op = [string, unknown[]];
type Call = { table: string; ops: Op[] };

/** A stand-in for the database that records every query; `answer` says what each returns. */
function fakeDb(answer: (c: Call) => { data?: unknown; count?: number; error?: { message: string } | null }) {
  const calls: Call[] = [];
  const db = {
    from(table: string) {
      const call: Call = { table, ops: [] };
      calls.push(call);
      const b: Record<string, unknown> = {};
      for (const op of ["select", "insert", "update", "upsert", "eq", "in", "is", "not"]) b[op] = (...args: unknown[]) => (call.ops.push([op, args]), b);
      b.maybeSingle = () => Promise.resolve({ error: null, ...answer(call) });
      b.then = (res: (v: unknown) => unknown) => Promise.resolve({ error: null, ...answer(call) }).then(res);
      return b;
    },
  };
  return { db: db as never, calls };
}
const has = (c: Call, op: string, first?: unknown) => c.ops.some(([o, a]) => o === op && (first === undefined || a[0] === first));

const NOW = new Date("2026-12-01T12:00:00Z");
const stripe = () => {
  const createBalanceTransaction = vi.fn(async () => ({}));
  return { stripe: { customers: { createBalanceTransaction } } as never, createBalanceTransaction };
};

/** Referral row, the referrer's reward count, the claim result and the referrer's profile. */
function scenario(opts: { row?: unknown; rewarded?: number; claimed?: boolean; profile?: unknown }) {
  return fakeDb((c) => {
    if (c.table === "referrals") {
      if (has(c, "update") && has(c, "is")) return { data: opts.claimed === false ? [] : [{ referred_id: "friend" }] };
      if (has(c, "update")) return { data: null };
      if (has(c, "in")) return { count: opts.rewarded ?? 0 };
      return { data: opts.row === undefined ? { referrer_id: "inviter", rewarded_at: null } : opts.row };
    }
    if (c.table === "profiles" && has(c, "select")) return { data: opts.profile ?? null };
    return { data: null };
  });
}

afterEach(() => {
  delete process.env.STRIPE_REFERRAL_COUPON;
  vi.unstubAllEnvs();
  vi.mocked(countServer).mockClear();
});

describe("which coupon is used", () => {
  it("is off for test keys and local development", () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_abc");
    expect(referralCoupon()).toBeNull();
    expect(paidOfferOn()).toBe(false);
    vi.stubEnv("STRIPE_SECRET_KEY", "");
    expect(referralCoupon()).toBeNull();
  });
  it("uses the live coupon on a live key, and an override wins, and \"off\" switches it off", () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_live_abc");
    expect(referralCoupon()).toBe(LIVE_REFERRAL_COUPON);
    expect(paidOfferOn()).toBe(true);
    vi.stubEnv("STRIPE_REFERRAL_COUPON", "other");
    expect(referralCoupon()).toBe("other");
    vi.stubEnv("STRIPE_REFERRAL_COUPON", "OFF");
    expect(referralCoupon()).toBeNull();
  });
});

describe("the friend's first month", () => {
  it("offers nothing until a coupon is configured", async () => {
    expect(await friendCoupon(fakeDb(() => ({ data: { referred_id: "f" } })).db, "f")).toBeNull();
  });
  it("offers the coupon to an invited account that has not paid, and to nobody else", async () => {
    process.env.STRIPE_REFERRAL_COUPON = "ref50";
    expect(await friendCoupon(fakeDb(() => ({ data: { referred_id: "f" } })).db, "f")).toBe("ref50");
    expect(await friendCoupon(fakeDb(() => ({ data: null })).db, "f")).toBeNull();
    const broken = { from: () => { throw new Error("down"); } } as never;
    expect(await friendCoupon(broken, "f")).toBeNull();
  });
});

describe("rewarding the inviter when a friend pays", () => {
  it("credits a monthly subscriber one month's price against their next invoice", async () => {
    const { db } = scenario({ profile: { plan: "pro", pro_until: null, stripe_customer_id: "cus_9" } });
    const { stripe: s, createBalanceTransaction } = stripe();
    expect(await rewardReferrer(db, s, "friend", NOW)).toBe("credit");
    expect(createBalanceTransaction).toHaveBeenCalledWith("cus_9", expect.objectContaining({ amount: -PRO_PLAN.pence, currency: PRO_PLAN.currency }));
    expect(countServer).toHaveBeenCalledWith("referral_paid", "credit");
  });
  it("gives a free account a month of Pro time", async () => {
    const s = scenario({ profile: { plan: "free", pro_until: null, stripe_customer_id: null } });
    expect(await rewardReferrer(s.db, stripe().stripe, "friend", NOW)).toBe("days");
    const upsert = s.calls.find((c) => c.table === "profiles" && has(c, "upsert"))!.ops.find(([o]) => o === "upsert")![1][0] as { id: string; plan: string; pro_until: string };
    expect(upsert).toMatchObject({ id: "inviter", plan: "pro" });
    expect(new Date(upsert.pro_until).getTime()).toBe(NOW.getTime() + REFERRAL_PAID.referrerDays * 864e5);
  });
  it("adds the month to the end of a Season Pass that is still running", async () => {
    const ends = new Date(NOW.getTime() + 10 * 864e5);
    const s = scenario({ profile: { plan: "pro", pro_until: ends.toISOString(), stripe_customer_id: "cus_1" } });
    expect(await rewardReferrer(s.db, stripe().stripe, "friend", NOW)).toBe("days");
    const upsert = s.calls.find((c) => c.table === "profiles" && has(c, "upsert"))!.ops.find(([o]) => o === "upsert")![1][0] as { pro_until: string };
    expect(new Date(upsert.pro_until).getTime()).toBe(ends.getTime() + REFERRAL_PAID.referrerDays * 864e5);
  });
  it("rewards once: nothing if already rewarded, no invite, or another request claimed it first", async () => {
    const { stripe: s, createBalanceTransaction } = stripe();
    expect(await rewardReferrer(scenario({ row: { referrer_id: "i", rewarded_at: "2026-11-30T00:00:00Z" } }).db, s, "friend", NOW)).toBeNull();
    expect(await rewardReferrer(scenario({ row: null }).db, s, "friend", NOW)).toBeNull();
    expect(await rewardReferrer(scenario({ claimed: false, profile: { plan: "pro", pro_until: null, stripe_customer_id: "c" } }).db, s, "friend", NOW)).toBeNull();
    expect(createBalanceTransaction).not.toHaveBeenCalled();
  });
  it("stops after the limit, and records that it did", async () => {
    const { stripe: s, createBalanceTransaction } = stripe();
    const sc = scenario({ rewarded: REFERRAL_PAID.maxRewards, profile: { plan: "pro", pro_until: null, stripe_customer_id: "c" } });
    expect(await rewardReferrer(sc.db, s, "friend", NOW)).toBe("capped");
    expect(createBalanceTransaction).not.toHaveBeenCalled();
    expect(countServer).toHaveBeenCalledWith("referral_paid", "capped");
  });
  it("reports a failed credit without throwing", async () => {
    const createBalanceTransaction = vi.fn(async () => {
      throw new Error("stripe down");
    });
    const sc = scenario({ profile: { plan: "pro", pro_until: null, stripe_customer_id: "c" } });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await rewardReferrer(sc.db, { customers: { createBalanceTransaction } } as never, "friend", NOW)).toBe("failed");
    expect(countServer).toHaveBeenCalledWith("webhook_failed", "referral-reward");
  });
});

describe("never ending a permanent Pro account", () => {
  it("skips the reward for Pro with no end date and no Stripe customer, and gives it no end date", async () => {
    const sc = scenario({ profile: { plan: "pro", pro_until: null, stripe_customer_id: null } });
    expect(await rewardReferrer(sc.db, stripe().stripe, "friend", NOW)).toBe("skipped");
    expect(sc.calls.some((c) => c.table === "profiles" && has(c, "upsert"))).toBe(false);
    expect(countServer).toHaveBeenCalledWith("referral_paid", "skipped");
  });
});

describe("taking a reward back after a refund or dispute", () => {
  const rewardedAt = (daysAgo: number) => new Date(NOW.getTime() - daysAgo * 864e5).toISOString();
  /** The referral row, the claim of the reversal, and the inviter's profile. */
  function reversal(row: unknown, profile: unknown, claimed = true) {
    return fakeDb((c) => {
      if (c.table === "referrals") {
        if (has(c, "update")) return { data: claimed ? [{ referred_id: "friend" }] : [] };
        return { data: row };
      }
      return { data: profile };
    });
  }
  it("cancels a credit with an equal charge on the inviter's balance", async () => {
    const sc = reversal({ referrer_id: "inviter", rewarded_at: rewardedAt(3), reward: "credit" }, { plan: "pro", pro_until: null, stripe_customer_id: "cus_9" });
    const { stripe: s, createBalanceTransaction } = stripe();
    expect(await reverseReward(sc.db, s, "friend", NOW)).toBe("reversed");
    expect(createBalanceTransaction).toHaveBeenCalledWith("cus_9", expect.objectContaining({ amount: PRO_PLAN.pence }));
    expect(countServer).toHaveBeenCalledWith("referral_paid", "reversed");
  });
  it("takes the Pro days back, and ends Pro if none are left", async () => {
    const shortLeft = new Date(NOW.getTime() + 10 * 864e5).toISOString();
    const a = reversal({ referrer_id: "inviter", rewarded_at: rewardedAt(2), reward: "days" }, { plan: "pro", pro_until: shortLeft, stripe_customer_id: null });
    expect(await reverseReward(a.db, stripe().stripe, "friend", NOW)).toBe("reversed");
    const upd = a.calls.filter((c) => c.table === "profiles").flatMap((c) => c.ops.filter(([o]) => o === "update").map(([, x]) => x[0] as Record<string, unknown>));
    expect(upd[0]).toMatchObject({ plan: "free", pro_until: null });
    const longLeft = new Date(NOW.getTime() + 50 * 864e5);
    const b = reversal({ referrer_id: "inviter", rewarded_at: rewardedAt(2), reward: "days" }, { plan: "pro", pro_until: longLeft.toISOString(), stripe_customer_id: null });
    await reverseReward(b.db, stripe().stripe, "friend", NOW);
    const upd2 = b.calls.filter((c) => c.table === "profiles").flatMap((c) => c.ops.filter(([o]) => o === "update").map(([, x]) => x[0] as Record<string, unknown>));
    expect(new Date(upd2[0].pro_until as string).getTime()).toBe(longLeft.getTime() - REFERRAL_PAID.referrerDays * 864e5);
  });
  it("leaves the reward alone for a late refund, a reward that was never given, or one already reversed", async () => {
    const { stripe: s, createBalanceTransaction } = stripe();
    expect(await reverseReward(reversal({ referrer_id: "i", rewarded_at: rewardedAt(CLAWBACK_DAYS + 5), reward: "credit" }, null).db, s, "friend", NOW)).toBeNull();
    expect(await reverseReward(reversal({ referrer_id: "i", rewarded_at: rewardedAt(1), reward: "capped" }, null).db, s, "friend", NOW)).toBeNull();
    expect(await reverseReward(reversal(null, null).db, s, "friend", NOW)).toBeNull();
    expect(await reverseReward(reversal({ referrer_id: "i", rewarded_at: rewardedAt(1), reward: "credit" }, { plan: "pro", stripe_customer_id: "c" }, false).db, s, "friend", NOW)).toBeNull();
    expect(createBalanceTransaction).not.toHaveBeenCalled();
  });
});
