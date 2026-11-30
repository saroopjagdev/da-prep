import type { SupabaseClient } from "@supabase/supabase-js";
import type Stripe from "stripe";
import { PRO_PLAN } from "@/lib/plans";
import { REFERRAL_PAID } from "@/lib/referrals";
import { countServer } from "@/lib/server/funnel";

type Db = Pick<SupabaseClient, "from">;

/** The coupon created in the live Stripe account: 50% off, once. */
export const LIVE_REFERRAL_COUPON = "INVITE50";

/**
 * The Stripe coupon for an invited friend's first month. STRIPE_REFERRAL_COUPON overrides it (set it to "off" to switch the
 * paid side off). Without it, a live Stripe key uses the live coupon and anything else (test keys, local development) has none,
 * because the live coupon does not exist in test mode.
 */
export function referralCoupon(): string | null {
  const set = process.env.STRIPE_REFERRAL_COUPON?.trim();
  if (set) return set.toLowerCase() === "off" ? null : set;
  return /^(sk|rk)_live_/.test(process.env.STRIPE_SECRET_KEY ?? "") ? LIVE_REFERRAL_COUPON : null;
}

/** Whether the paid side of invites is switched on. */
export const paidOfferOn = () => referralCoupon() !== null;

/**
 * The Stripe coupon to put on this person's first Pro checkout: only for an account that joined with an invite and has not
 * paid yet, and only once the coupon is configured. Never throws.
 */
export async function friendCoupon(a: Db, uid: string): Promise<string | null> {
  const coupon = referralCoupon();
  if (!coupon) return null;
  try {
    const { data } = await a.from("referrals").select("referred_id").eq("referred_id", uid).is("rewarded_at", null).maybeSingle();
    return data ? coupon : null;
  } catch {
    return null;
  }
}

export type RewardKind = "days" | "credit" | "capped" | "failed";

/**
 * A friend has paid: reward the person who invited them, once. If the inviter pays monthly they get a credit of one month's
 * price against their next invoice; otherwise (free, or on a Season Pass) their Pro time is extended by a month, from now or
 * from the end of the time they already have. A limit stops anyone earning more than REFERRAL_PAID.maxRewards. The reward is
 * claimed in the database before it is given, so a retried webhook cannot give it twice. Never throws.
 */
export async function rewardReferrer(
  a: Db,
  stripe: Pick<Stripe, "customers">,
  referredId: string,
  now = new Date(),
): Promise<RewardKind | null> {
  try {
    const { data: row } = await a.from("referrals").select("referrer_id, rewarded_at").eq("referred_id", referredId).maybeSingle();
    if (!row || row.rewarded_at) return null;
    const referrer = row.referrer_id as string;

    const { count } = await a.from("referrals").select("referred_id", { count: "exact", head: true }).eq("referrer_id", referrer).in("reward", ["days", "credit"]);
    const capped = (count ?? 0) >= REFERRAL_PAID.maxRewards;

    // Claim it first: only one caller gets the row back, so only one gives the reward.
    const { data: claimed } = await a
      .from("referrals")
      .update({ rewarded_at: now.toISOString(), reward: capped ? "capped" : "pending" })
      .eq("referred_id", referredId)
      .is("rewarded_at", null)
      .select("referred_id");
    if (!claimed || claimed.length === 0) return null;
    if (capped) {
      await countServer("referral_paid", "capped");
      return "capped";
    }

    const { data: p } = await a.from("profiles").select("plan, pro_until, stripe_customer_id").eq("id", referrer).maybeSingle();
    let kind: RewardKind;
    try {
      if (p?.plan === "pro" && !p.pro_until && p.stripe_customer_id) {
        await stripe.customers.createBalanceTransaction(p.stripe_customer_id as string, {
          amount: -PRO_PLAN.pence,
          currency: PRO_PLAN.currency,
          description: "Level6 invite reward: a month of Pro",
        });
        kind = "credit";
      } else {
        const from = p?.pro_until && new Date(p.pro_until as string) > now ? new Date(p.pro_until as string) : now;
        const until = new Date(from.getTime() + REFERRAL_PAID.referrerDays * 864e5);
        const { error } = await a.from("profiles").upsert({ id: referrer, plan: "pro", pro_until: until.toISOString() });
        if (error) throw new Error(error.message);
        kind = "days";
      }
    } catch (e) {
      console.error("referral reward failed", (e as Error)?.message);
      await a.from("referrals").update({ reward: "failed" }).eq("referred_id", referredId);
      await countServer("webhook_failed", "referral-reward");
      return "failed";
    }
    await a.from("referrals").update({ reward: kind }).eq("referred_id", referredId);
    await countServer("referral_paid", kind);
    return kind;
  } catch (e) {
    console.error("referral reward failed", (e as Error)?.message);
    return "failed";
  }
}
