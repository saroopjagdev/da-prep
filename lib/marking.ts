// The shared way every piece of marked practice (mock interview answers, written reviews, assessment-centre exercises)
// is marked. The model never decides a mark. It judges a fixed list of indicators for each piece of work and, for every
// one it says is shown, quotes the candidate's own words. Code then checks each quotation really is in the text and works
// out the marks, so the same evidence always gives the same mark and a mark can never rest on something the candidate
// did not write or say. An indicator can also be decided by code alone (a word count, for example) through `auto`.

export type IndicatorSource = "official" | "reported";
export type Indicator = {
  id: string;
  /** What the work would show, written so a candidate can act on it. */
  text: string;
  /** Where the standard comes from, for the repo's records only. It is not shown on the site. */
  source: IndicatorSource;
  quote?: string;
  url: string;
  /** True for judgements about an absence (no slips, no unnecessary details) that cannot be quoted. */
  noEvidence?: boolean;
};

export type Status = "shown" | "partly" | "not";
export type IndicatorResult = Indicator & { status: Status; evidence: string; verified: boolean };
export type RawIndicator = { id: string; status: Status; evidence?: string };
export type AutoResult = { status: Status; evidence: string };

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** True only when the quoted words really are in the text (ignoring case and punctuation). */
export function evidenceInAnswer(answer: string, evidence: string): boolean {
  const e = norm(evidence);
  return e.length >= 6 && norm(answer).includes(e);
}

/**
 * Combine what the model judged with the indicators we asked about. Empty work, an indicator the model skipped, or a "shown"
 * or "partly" without a real quotation from the text all count as not shown. `auto` holds indicators decided by code alone.
 */
export function resolveIndicators(anchors: Indicator[], raw: RawIndicator[] | undefined, text: string, auto: Record<string, AutoResult> = {}): IndicatorResult[] {
  const empty = text.trim() === "" || text.trim() === "(no answer given)" || text.trim() === "(no answer)";
  return anchors.map((a) => {
    const fixed = auto[a.id];
    if (fixed) return { ...a, status: empty ? "not" : fixed.status, evidence: empty ? "" : fixed.evidence, verified: true };
    const r = raw?.find((x) => x.id === a.id);
    if (empty || !r || r.status === "not") return { ...a, status: "not", evidence: "", verified: true };
    if (a.noEvidence) return { ...a, status: r.status, evidence: "", verified: true };
    const ok = evidenceInAnswer(text, r.evidence ?? "");
    return ok ? { ...a, status: r.status, evidence: (r.evidence ?? "").trim(), verified: true } : { ...a, status: "not", evidence: "", verified: false };
  });
}

/** Share of indicators shown: 1 for shown, one half for partly. */
export const indicatorShare = (rs: IndicatorResult[]) => (rs.length ? rs.reduce((s, r) => s + (r.status === "shown" ? 1 : r.status === "partly" ? 0.5 : 0), 0) / rs.length : 0);

export const bandFor = (share: number) => (share >= 0.75 ? "Strong" : share >= 0.5 ? "Developing" : "Not yet");

/** The list of indicators for the model's prompt, one block per piece of work. */
export const indicatorPrompt = (blocks: { label: string; anchors: Indicator[] }[]) =>
  `<indicators>\n${blocks.map((b) => `For ${b.label}:\n${b.anchors.map((a) => `- ${a.id}: ${a.text}`).join("\n")}`).join("\n\n")}\n</indicators>`;

/** The instructions about indicators that every marking prompt carries. */
export const INDICATOR_RULES =
  'For each piece of work you are given a list of indicators (an id and what it would show). For every indicator, judge only from the words of the work: "shown" if it clearly does it, "partly" if there is a hint of it, "not" if it is absent. For "shown" and "partly" you MUST put in "evidence" the exact words from the work that show it, copied character for character (never paraphrased, at least a few words); leave "evidence" empty for "not". Judge only the content of what was written or said, never delivery, accent, spelling, tone or how it sounded or looked.';
