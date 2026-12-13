// The text on an employer's share card: the picture that appears when someone pastes the page into a group chat.
// It follows the same dates as the tracker, so "Closes in 9 days" stays true without anyone editing it.

import { opportunityRows } from "@/lib/opportunities";

export type Card = { name: string; headline: string; sub: string; tone: "open" | "soon" | "closed" | "info" };

const DAY = 86_400_000;
const short = (t: string | undefined | null, n = 40) => (t && t.length <= n ? t : null);

export function cardFor(slug: string, today = new Date()): Card | null {
  const r = opportunityRows(today).find((x) => x.slug === slug || x.pageSlug === slug);
  if (!r) return null;
  const info: Card = { name: r.name, headline: "Dates, tests and interview", sub: "Degree apprenticeship guide", tone: "info" };
  if (r.status === "open") {
    if (r.closesIso) {
      const days = Math.ceil((Date.parse(`${r.closesIso}T23:59:59Z`) - today.getTime()) / DAY);
      const headline = days <= 0 ? "Closes today" : days === 1 ? "Closes tomorrow" : `Closes in ${days} days`;
      return { name: r.name, headline, sub: `Applications close ${r.closes}`, tone: "open" };
    }
    if (r.rolling) return { name: r.name, headline: "Open now", sub: "Closes when full, so apply early", tone: "open" };
    return { name: r.name, headline: "Open now", sub: short(r.closes) ? `Closes ${short(r.closes)}` : "Check their page for the closing date", tone: "open" };
  }
  if (r.status === "opening-soon") return { name: r.name, headline: short(r.opens, 24) ? `Opens ${short(r.opens, 24)}` : "Opening soon", sub: "Get ready before it opens", tone: "soon" };
  if (r.status === "closed") return { name: r.name, headline: "Closed for now", sub: "See when it opens again", tone: "closed" };
  return info;
}
