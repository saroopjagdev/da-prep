// An employer spotlight for the LinkedIn Page: the same plain-English summary that sits at the top of the employer's page
// on the site (lib/firms/glance.ts), with the stages, pay, length and entry rows. Nothing new is claimed here, and a row
// that says "not stated" or "not published" is left out rather than shown. No AI is used.
import { FIRMS } from "@/lib/firms";
import { glance } from "@/lib/firms/glance";

const SHOWN = ["Stages", "Pay", "Length", "Entry"];
const MAX_VALUE = 140;
/** Research notes that must never reach a public post: gaps, blocked pages, "we saw", and similar. */
const NOTE = /\bnot (in the|retrievable|published|stated|confirmed|found|clear)|\bwere not\b|\bwe (saw|read|found)\b|summar|\b403\b|\bcheck\b|\bunclear\b|\bunconfirmed\b|\bsearch(ed)?\b|\bprevious\b|\b20(1\d|2[0-5]) (intake|entry)\b/i;
/** A value is clean when it holds no research note, has balanced brackets, and is not cut off mid-sentence. */
export function isCleanValue(v: string): boolean {
  const open = (v.match(/\(/g) ?? []).length;
  const close = (v.match(/\)/g) ?? []).length;
  return !NOTE.test(v) && open === close && v.length <= MAX_VALUE && !/\b(excl|incl|e\.g|i\.e|approx)\.?$/i.test(v.trim());
}
const TAGS = "#DegreeApprenticeships #Apprenticeships #SchoolLeavers #CareersAdvice";

type Spotlight = { name: string; slug: string; lines: string[] };

/** Firms with enough known facts to be worth a post: the stages and at least two other rows. */
function eligible(): Spotlight[] {
  const out: Spotlight[] = [];
  for (const f of FIRMS) {
    const rows = glance(f).filter((r) => SHOWN.includes(r.label) && isCleanValue(r.value));
    if (!rows.some((r) => r.label === "Stages") || rows.length < 3) continue;
    out.push({ name: f.name, slug: f.slug, lines: rows.map((r) => `• ${r.label}: ${r.value}`) });
  }
  return out.sort((a, b) => a.slug.localeCompare(b.slug));
}

/** The spotlight for a slot number (wraps round the eligible firms), or null if there are none. */
export function spotlightPost(slot: number, siteUrl: string): { name: string; text: string; link: string } | null {
  const list = eligible();
  if (list.length === 0) return null;
  const s = list[((slot % list.length) + list.length) % list.length];
  const link = `${siteUrl}/employers/${s.slug}?utm_source=linkedin&utm_campaign=spotlight&utm_content=${s.slug}`;
  const text = [`${s.name}: how the degree apprenticeship process works`, "", ...s.lines, "", "The full process, with practice for each stage:", link, "", TAGS].join("\n");
  return { name: s.name, text, link };
}
