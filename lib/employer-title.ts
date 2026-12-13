// The end of an employer page's search title, so the result itself says where applications stand ("open until 18 Dec 2026").
// People searching "[employer] degree apprenticeship" want to know if they can apply, and a title that answers it gets
// more clicks than one that lists topics. It follows the tracker's dates, so it is never edited by hand.

import { opportunityRows } from "@/lib/opportunities";

export const TITLE_FALLBACK = "dates, online assessment and interview";

const short = (t: string | undefined | null) => (t && t.length <= 14 ? t : null);

export function titleTail(slug: string, today = new Date()): string {
  const r = opportunityRows(today).find((x) => x.slug === slug);
  if (!r) return TITLE_FALLBACK;
  if (r.status === "open") {
    if (r.rolling) return "open now, closes when full";
    const closes = short(r.closes);
    return closes ? `open until ${closes}` : "open now";
  }
  if (r.status === "opening-soon") {
    const opens = short(r.opens);
    return opens ? `opens ${opens}` : TITLE_FALLBACK;
  }
  return TITLE_FALLBACK;
}
