// What a mock-interview answer is marked against. Every indicator below is either an OFFICIAL published statement (the
// Civil Service Success Profiles behaviours, at the entry grades AA and AO, quoted as published) or REPORTED guidance from
// candidate and prep sources that docs/research/13-video-interviews.md section 4 records. Nothing here is invented, and
// nothing here is any employer's own mark scheme: HireVue says its AI scoring reads the transcript of what a candidate
// says against role-specific competencies using behaviourally anchored rating scales (BARS), and that employers set those
// criteria, so we mark against published behaviours and say so. Research and sources: docs/research/21-interview-marking.md.
import type { Stage } from "@/lib/interview";

export type IndicatorSource = "official" | "reported";
export type Indicator = {
  id: string;
  /** What the answer would show, written so a candidate can act on it. */
  text: string;
  source: IndicatorSource;
  /** For official indicators, the published words this is taken from. */
  quote?: string;
  url: string;
};

const CS = "https://www.gov.uk/government/publications/success-profiles/success-profiles-civil-service-behaviours";
const MC = "https://managementconsulted.com/hirevue-interview/";
const IG = "https://blog.theinterviewguys.com/morgan-stanley-hirevue-questions/";

const official = (id: string, text: string, quote: string): Indicator => ({ id, text, source: "official", quote, url: CS });

const STAR = official("star", "Sets the scene, shows what you did and how, and gives the outcome", "set the scene, show what and how you did and the overall outcome");
const OWN: Indicator = { id: "own-part", text: "Says what you personally did, not only what the team did", source: "reported", url: MC };
const RESULT: Indicator = { id: "result", text: "Gives a result, with a number or a clear measure where you can", source: "reported", url: MC };
const SPECIFIC: Indicator = { id: "specific", text: "Is specific to a real example or to this employer, not general", source: "reported", url: IG };
const OWN_STORY: Indicator = { id: "own-story", text: "Links the reason to your own experience or interests, not to prestige", source: "reported", url: IG };
const NAMES_ROLE: Indicator = { id: "names-role", text: "Names the specific role, programme or team and what draws you to it", source: "reported", url: IG };

// Official behaviours at entry grades (AA and AO), grouped by the question theme they fit. Wording of `quote` is as published.
const WORK_TOGETHER = [
  official("cs-team-contribute", "Contributes to the whole team's work and is open to taking on different roles", "proactively contribute to the work of the whole team and remain open to taking on new and different roles"),
  official("cs-team-listen", "Listens to other views and checks understanding before responding", "listen to alternative perspectives and needs, responding sensitively and checking understanding where necessary"),
  official("cs-team-help", "Asks for help when needed and supports others", "ask for help when needed and support others when the opportunity arises"),
];
const DECIDE = [
  official("cs-decide-info", "Uses guidance, analyses information and asks colleagues for input before deciding", "use guidance, analyse relevant information and ask colleagues for input to support decision making"),
  official("cs-decide-gaps", "Spots and deals with errors or gaps in information before deciding", "identify and deal with any errors or gaps in information before making a decision"),
  official("cs-decide-others", "Considers who is affected by the decision and how", "consider the diverse needs of those affected by decisions and how it will impact them"),
];
const LEARN = [
  official("cs-learn-gaps", "Identifies gaps in your skills and makes a plan to develop them", "identify gaps in your skills and knowledge and make plans of how to develop these"),
  official("cs-learn-feedback", "Listens to feedback and acts on it", "listen to and act on feedback from colleagues to find areas you can develop"),
  official("cs-learn-share", "Learns new procedures and helps colleagues to do the same", "learn new procedures and help colleagues to do the same"),
];
const WENT_WRONG = [
  official("cs-own-accountable", "Takes personal accountability for your part", "show enthusiasm for your work and take personal accountability for your role"),
  official("cs-wrong-feedback", "Listens to feedback and acts on it", "listen to and act on feedback from colleagues to find areas you can develop"),
  official("cs-wrong-prevent", "Identifies the problem, reports it and offers solutions", "act to prevent problems by identifying issues, reporting them and providing solutions"),
];
const ORGANISE = [
  official("cs-org-time", "Plans, organises and manages your own time to deliver quality work", "plan, organise and manage your own time to deliver a high quality service"),
  official("cs-org-pace", "Works with focus and pace to get the job done on time and to a high standard", "always work with focus and pace to get the job done on time and to a high standard"),
  official("cs-org-update", "Keeps managers and others updated on progress", "keep managers and stakeholders updated on how work is progressing"),
];

const COMPETENCY_THEMES = [WORK_TOGETHER, DECIDE, LEARN, WENT_WRONG, ORGANISE];

const ETHICS_THEMES: Indicator[][] = [
  [
    official("cs-eth-report", "Identifies the problem, reports it and offers solutions", "act to prevent problems by identifying issues, reporting them and providing solutions"),
    official("cs-eth-help", "Asks for help or checks with the right person", "ask for help when needed and support others when the opportunity arises"),
    official("cs-eth-fair", "Acts in a fair, inclusive and respectful way towards others", "act in a fair, inclusive and respectful way when dealing with others"),
  ],
  [
    official("cs-eth-account", "Takes personal accountability, even when it is harder", "show enthusiasm for your work and take personal accountability for your role"),
    official("cs-eth-honest", "Is honest and truthful about what happened and what you think", "remain honest and truthful when explaining opinions"),
    STAR,
  ],
  [
    official("cs-eth-policy", "Follows the policies, procedures and rules that apply", "follow the relevant policies, procedures and rules that apply to the job"),
    official("cs-eth-honest", "Is honest and truthful about what you would say and why", "remain honest and truthful when explaining opinions"),
    official("cs-eth-help", "Asks for help or checks with the right person", "ask for help when needed and support others when the opportunity arises"),
  ],
  [
    official("cs-eth-policy", "Does not skip the rules or checks that apply", "follow the relevant policies, procedures and rules that apply to the job"),
    official("cs-org-update", "Tells the manager early and keeps them updated", "keep managers and stakeholders updated on how work is progressing"),
    official("cs-org-time", "Plans and manages time to still deliver quality work", "plan, organise and manage your own time to deliver a high quality service"),
  ],
  [
    official("cs-eth-consequences", "Considers the wider consequences of your own actions", "demonstrate consideration of the wider consequences of own actions"),
    official("cs-eth-customers", "Understands what customers need and expect", "gain a clear understanding of customers' needs and expectations"),
    official("cs-eth-diverse", "Considers the varied impact on people with different needs", "consider the varied impact your work could have on individuals with different needs and from other backgrounds"),
  ],
];

/**
 * The indicators an answer is marked against, for the stage and the position of the question in the interview.
 * Competency and ethics questions use the published behaviours for their theme. Motivation, strengths, commercial
 * and technical answers have no published rubric at this level, so they are marked only on the reported guidance
 * every source agrees on, and `rubricNote` says so.
 */
export function anchorsFor(stage: Stage, index: number): Indicator[] {
  const i = Math.max(0, Math.min(index, 4));
  switch (stage) {
    case "competency":
      return [STAR, ...COMPETENCY_THEMES[i], OWN, RESULT];
    case "ethics":
      return [...ETHICS_THEMES[i], SPECIFIC];
    case "motivation":
      return [NAMES_ROLE, OWN_STORY, SPECIFIC];
    case "strengths":
      return [SPECIFIC, OWN];
    case "commercial":
      return [SPECIFIC, OWN_STORY];
    case "technical":
      return [SPECIFIC, OWN];
  }
}

export const rubricNote = (stage: Stage): string =>
  stage === "competency" || stage === "ethics"
    ? "Marked against the Civil Service behaviours published for entry-level roles, plus reported guidance on answer structure. Your employer may use different criteria."
    : "There is no published rubric for this kind of answer at this level, so it is marked only on guidance candidates and prep sources agree on. Treat it as practice, not a prediction.";

export type Status = "shown" | "partly" | "not";
export type IndicatorResult = Indicator & { status: Status; evidence: string; verified: boolean };
export type RawIndicator = { id: string; status: Status; evidence?: string };

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** True only when the quoted words really are in the answer (ignoring case and punctuation). */
export function evidenceInAnswer(answer: string, evidence: string): boolean {
  const e = norm(evidence);
  return e.length >= 6 && norm(answer).includes(e);
}

/**
 * Combine what the model judged with the indicators we asked about. An answer with no words, an indicator the model skipped, or a
 * "shown" or "partly" without a real quotation from the answer all count as not shown, so a mark can never rest on something
 * the candidate did not say.
 */
export function resolveIndicators(anchors: Indicator[], raw: RawIndicator[] | undefined, answer: string): IndicatorResult[] {
  const empty = answer.trim() === "" || answer.trim() === "(no answer given)";
  return anchors.map((a) => {
    const r = raw?.find((x) => x.id === a.id);
    if (empty || !r || r.status === "not") return { ...a, status: "not", evidence: "", verified: true };
    const ok = evidenceInAnswer(answer, r.evidence ?? "");
    return ok ? { ...a, status: r.status, evidence: (r.evidence ?? "").trim(), verified: true } : { ...a, status: "not", evidence: "", verified: false };
  });
}

/** Share of indicators shown: 1 for shown, one half for partly. */
export const indicatorShare = (rs: IndicatorResult[]) => (rs.length ? rs.reduce((s, r) => s + (r.status === "shown" ? 1 : r.status === "partly" ? 0.5 : 0), 0) / rs.length : 0);

export const bandFor = (share: number) => (share >= 0.75 ? "Strong" : share >= 0.5 ? "Developing" : "Not yet");

type TurnShape = { score: number; indicators?: unknown };
/** Replace the model's scores with ones worked out from the verified indicators, so the same evidence always gives the same mark. */
export function applyIndicators<T extends TurnShape>(out: { overall: number; turns: T[] }, turns: { answer: string }[], stage: Stage, raw: (RawIndicator[] | undefined)[]) {
  const resolved = turns.map((t, i) => resolveIndicators(anchorsFor(stage, i), raw[i], t.answer));
  const scored = out.turns.map((t, i) => ({ ...t, indicators: resolved[i], score: Math.round(indicatorShare(resolved[i]) * 10) }));
  const overall = scored.length ? Math.round((scored.reduce((s, t) => s + t.score, 0) / scored.length) * 10) : 0;
  return { ...out, overall, turns: scored };
}
