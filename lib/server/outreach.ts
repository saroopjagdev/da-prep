import { buildAskEmail, type AskKind } from "@/lib/outreach";
import { isAdminEmail } from "@/lib/server/admin-access";
import { sendWithResend, type SendFn } from "@/lib/server/alerts";
import { admin } from "@/lib/server/auth";

/** One switch for the automated questions and the weekly numbers email. Off unless set, so deploying sends nothing. */
export const outreachOn = () => process.env.OUTREACH_EMAILS_ENABLED === "true";

/**
 * Sends one question to one account, at most once per kind. Skips admins, unconfirmed addresses and anyone who has
 * unsubscribed. Needs a contact address, because the email asks the person to reply. Never throws: it runs inside the
 * payment webhook, which must not fail because an email did.
 */
export async function sendAsk(userId: string, kind: AskKind, send: SendFn = sendWithResend): Promise<boolean> {
  try {
    if (!outreachOn() || !process.env.NEXT_PUBLIC_CONTACT_EMAIL) return false;
    const a = admin();
    if (!a) return false;
    const { data: u } = await a.auth.admin.getUserById(userId);
    const to = u.user?.email;
    if (!to || !u.user?.email_confirmed_at || isAdminEmail(to)) return false;

    await a.from("alert_prefs").upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: true });
    const { data: pref } = await a.from("alert_prefs").select("token, nudges_off").eq("user_id", userId).maybeSingle();
    if (!pref?.token || pref.nudges_off) return false;

    // Claim it before sending: Stripe can deliver an event twice, and the primary key lets only one of them through.
    const { error: claimed } = await a.from("nudge_sent").insert({ user_id: userId, kind });
    if (claimed) return false;
    const sent = await send(to, buildAskEmail(kind, pref.token));
    if (!sent) await a.from("nudge_sent").delete().eq("user_id", userId).eq("kind", kind);
    return sent;
  } catch (e) {
    console.error("outreach email failed", kind, (e as Error)?.message);
    return false;
  }
}
