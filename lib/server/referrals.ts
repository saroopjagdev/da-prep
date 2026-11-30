import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { REFERRAL, cleanCode, codeFromBytes, referralExtra, type ReferralSummary } from "@/lib/referrals";
import { countServer } from "@/lib/server/funnel";
import { paidOfferOn } from "@/lib/server/referral-rewards";

type Db = Pick<SupabaseClient, "from">;

/** This account's invite code, made the first time it is asked for. Null if the database is not reachable. */
export async function codeFor(a: Db, uid: string): Promise<string | null> {
  const { data: have } = await a.from("referral_codes").select("code").eq("user_id", uid).maybeSingle();
  if (have?.code) return have.code as string;
  for (let i = 0; i < 5; i++) {
    const code = codeFromBytes(randomBytes(REFERRAL.codeLength));
    const { error } = await a.from("referral_codes").insert({ user_id: uid, code });
    if (!error) return code;
    // Another request made this account's code first: use it. A clash with someone else's code: try a new one.
    const { data: again } = await a.from("referral_codes").select("code").eq("user_id", uid).maybeSingle();
    if (again?.code) return again.code as string;
  }
  return null;
}

async function counts(a: Db, uid: string) {
  const [referred, qualified, joined] = await Promise.all([
    a.from("referrals").select("referred_id", { count: "exact", head: true }).eq("referred_id", uid),
    a.from("referrals").select("referred_id", { count: "exact", head: true }).eq("referrer_id", uid).not("qualified_at", "is", null),
    a.from("referrals").select("referred_id", { count: "exact", head: true }).eq("referrer_id", uid),
  ]);
  return { referred: (referred.count ?? 0) > 0, qualified: qualified.count ?? 0, joined: joined.count ?? 0 };
}

/** How many more of each free allowance invites have added for this account. Never throws: a failure means no extra. */
export async function extraAllowance(a: Db, uid: string): Promise<number> {
  try {
    const c = await counts(a, uid);
    return referralExtra({ referred: c.referred, qualifiedFriends: c.qualified });
  } catch {
    return 0;
  }
}

/** The invite page's numbers for this account. */
export async function referralSummary(a: Db, uid: string): Promise<ReferralSummary | null> {
  const code = await codeFor(a, uid);
  if (!code) return null;
  const c = await counts(a, uid);
  const { count: months } = await a.from("referrals").select("referred_id", { count: "exact", head: true }).eq("referrer_id", uid).in("reward", ["days", "credit"]);
  return {
    code,
    joined: c.joined,
    qualified: c.qualified,
    referred: c.referred,
    extra: referralExtra({ referred: c.referred, qualifiedFriends: c.qualified }),
    paidOffer: paidOfferOn(),
    monthsEarned: months ?? 0,
  };
}

export type ClaimResult = { ok: true } | { ok: false; reason: "bad-code" | "unknown-code" | "own-code" | "not-new" | "not-confirmed" | "already" | "error" };

/**
 * Record that this new account joined with a friend's code. Only a code that exists, that is not their own, and only for an
 * account created in the last few days; an account can be invited once. The friend's bonus applies from now.
 */
export async function claim(a: Db, user: { id: string; created_at?: string; email_confirmed_at?: string | null }, raw: unknown, now = new Date()): Promise<ClaimResult> {
  const code = cleanCode(raw);
  if (!code) return { ok: false, reason: "bad-code" };
  // Only an account whose email address has been confirmed, so a pile of made-up addresses cannot be used to farm rewards.
  if (!user.email_confirmed_at) return { ok: false, reason: "not-confirmed" };
  const created = user.created_at ? new Date(user.created_at).getTime() : 0;
  if (!created || now.getTime() - created > REFERRAL.newAccountDays * 864e5) return { ok: false, reason: "not-new" };
  const { data: owner, error: findError } = await a.from("referral_codes").select("user_id").eq("code", code).maybeSingle();
  if (findError) return { ok: false, reason: "error" };
  if (!owner?.user_id) return { ok: false, reason: "unknown-code" };
  if (owner.user_id === user.id) return { ok: false, reason: "own-code" };
  const { error } = await a.from("referrals").insert({ referred_id: user.id, referrer_id: owner.user_id });
  if (error) return { ok: false, reason: (error as { code?: string }).code === "23505" ? "already" : "error" };
  await countServer("referral_joined");
  return { ok: true };
}

/** An invited account has used something: from now the person who invited them gets their reward. Cheap, and safe to call every time. */
export async function markQualified(a: Db, uid: string): Promise<void> {
  try {
    const { data } = await a.from("referrals").update({ qualified_at: new Date().toISOString() }).eq("referred_id", uid).is("qualified_at", null).select("referred_id");
    if (data && data.length > 0) await countServer("referral_qualified");
  } catch {
    /* the reward is never worth failing a real use for */
  }
}
