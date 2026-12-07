import type { Email } from "@/lib/alerts";
import { sendWithResend, type SendFn } from "@/lib/server/alerts";
import { admin } from "@/lib/server/auth";
import { outreachOn } from "@/lib/server/outreach";
import { alertRecipients } from "@/lib/server/payment-health";

export const DIGEST_EVENTS: [event: string, label: string][] = [
  ["landing_view", "Landing page views"],
  ["signed_in", "Sign-ins"],
  ["follow_done", "Deadline follows from employer pages"],
  ["apply_click", "Tracker apply clicks"],
  ["pricing_view", "Pricing page views"],
  ["checkout_start", "Checkouts started"],
  ["pro_started", "Pro started"],
  ["pro_ended", "Pro ended"],
];

export type DigestRow = { day: string; event: string; n: number };

const dayBefore = (now: Date, n: number) => new Date(now.getTime() - n * 86_400_000).toISOString().slice(0, 10);

/** The last seven whole days against the seven before them. Today is left out because it is not over. */
export function buildDigest(rows: DigestRow[], now: Date): Email {
  const from = dayBefore(now, 7);
  const today = dayBefore(now, 0);
  const sum = (event: string, recent: boolean) => rows.filter((r) => r.event === event && r.day < today && r.day >= from === recent).reduce((t, r) => t + r.n, 0);
  const lines = DIGEST_EVENTS.map(([event, label]) => `${label}: ${sum(event, true)} (week before: ${sum(event, false)})`);
  const subject = `Level6 week to ${dayBefore(now, 1)}`;
  const text = [...lines, "", "These are site counters. Payments are in Stripe, search figures in Search Console."].join("\n");
  return { subject, text, html: `<pre style="font:14px/1.6 sans-serif">${text}</pre>`, headers: {} };
}

export type DigestResult = { skipped?: string; sent: number };

/** Mondays only: emails the week's numbers to the owners, once. Never throws, so the other daily jobs are unaffected. */
export async function runDigest(now = new Date(), send: SendFn = sendWithResend): Promise<DigestResult> {
  try {
    if (!outreachOn()) return { skipped: "OUTREACH_EMAILS_ENABLED is not true", sent: 0 };
    if (now.getUTCDay() !== 1) return { skipped: "Not Monday", sent: 0 };
    const a = admin();
    if (!a) return { skipped: "Supabase is not configured", sent: 0 };

    const rows: DigestRow[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await a
        .from("funnel_daily")
        .select("day, event, n")
        .gte("day", dayBefore(now, 14))
        .in("event", DIGEST_EVENTS.map(([e]) => e))
        .order("day")
        .order("event")
        .order("source")
        .order("campaign")
        .range(from, from + 999);
      if (error) return { skipped: `funnel_daily: ${error.message}`, sent: 0 };
      rows.push(...((data ?? []) as DigestRow[]));
      if (!data || data.length < 1000) break;
    }

    // The job's address can be called again, so a row for today marks the digest as done. Browsers cannot write this event.
    const { error: claimed } = await a.from("funnel_daily").insert({ day: dayBefore(now, 0), event: "digest_sent", source: "", campaign: "", n: 1 });
    if (claimed) return { skipped: "Already sent today", sent: 0 };

    const email = buildDigest(rows, now);
    let sent = 0;
    for (const to of alertRecipients()) if (await send(to, email)) sent++;
    return { sent };
  } catch (e) {
    console.error("weekly digest failed", (e as Error)?.message);
    return { skipped: "failed", sent: 0 };
  }
}
