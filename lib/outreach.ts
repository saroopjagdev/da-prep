// The short "just reply" questions we send people: why they cancelled, why they subscribed, and how it is going.
// Pure: sending and the database are in lib/server/outreach.ts. One question, no sales pitch, nothing offered in return,
// and the same one-click stop as every other email.
import type { Email } from "@/lib/alerts";
import { emailP, emailShell, esc } from "@/lib/email-layout";
import { CONTACT_EMAIL, OPERATOR_NAME } from "@/lib/legal";
import { SITE_URL } from "@/lib/site";

export type AskKind = "cancel-ask" | "pro-ask" | "feedback-ask";

export const ASKS: Record<AskKind, { subject: string; lines: string[]; why: string }> = {
  "cancel-ask": {
    subject: "Quick question about Level6",
    lines: ["You've cancelled Pro, which is completely fine. You keep it until the end of the time you paid for.", "What was missing, or what didn't work for you? Just reply to this email. One line helps a lot."],
    why: "You are getting this once because you cancelled Level6 Pro.",
  },
  "pro-ask": {
    subject: "Thank you, and one question",
    lines: ["Thank you for getting Level6 Pro.", "What made you decide to? Just reply to this email. One line is plenty, and tell us too if anything isn't working."],
    why: "You are getting this once because you started Level6 Pro.",
  },
  "feedback-ask": {
    subject: "Quick question about Level6",
    lines: ["You've had a go at a few things on Level6 now.", "What's the one thing that would make it more useful to you? Just reply to this email. One line helps a lot."],
    why: "You are getting this once because you have been using Level6.",
  },
};

export function buildAskEmail(kind: AskKind, unsubscribeToken: string, site = SITE_URL): Email {
  const { subject, lines, why } = ASKS[kind];
  const unsub = `${site}/unsubscribe?t=${unsubscribeToken}`;
  const oneClick = `${site}/api/alerts/unsubscribe?t=${unsubscribeToken}`;
  const sign = `${OPERATOR_NAME}${CONTACT_EMAIL ? `, ${CONTACT_EMAIL}` : ""}`;
  const text = ["Hi,", "", ...lines.flatMap((l) => [l, ""]), "Thanks,", "Level6", "", `${why} Stop these and deadline emails with one click: ${unsub}`, sign].join("\n");
  const html = emailShell({
    site,
    preheader: "Just reply to this email.",
    heading: subject,
    bodyHtml: ["Hi,", ...lines, "Thanks,<br>Level6"].map((l, i, all) => emailP(i === all.length - 1 ? l : esc(l))).join("\n"),
    footerHtml: `${esc(why)} <a href="${esc(unsub)}" style="color:#5d6e6f">Stop these and deadline emails</a>.<br>${esc(sign)}`,
  });
  return { subject, text, html, headers: { "List-Unsubscribe": `<${oneClick}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } };
}
