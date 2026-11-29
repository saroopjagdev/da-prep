// What a mock-interview answer is marked against. Each indicator is either OFFICIAL (a published statement: the Civil Service
// Success Profiles behaviours at entry grades AA and AO and the Civil Service strengths framework, quoted as published, the
// UCAS personal statement questions, or the employer's own published values) or REPORTED (guidance that university careers
// services, professional bodies and prep sources agree on, recorded in docs/research/21-interview-marking.md). Nothing is
// invented. Sources are for our records and are not shown on the site. The marking engine is in lib/marking.ts.
import type { Stage } from "@/lib/interview";
import { indicatorShare, resolveIndicators, type Indicator, type RawIndicator } from "@/lib/marking";

export { bandFor, evidenceInAnswer, indicatorShare, resolveIndicators } from "@/lib/marking";
export type { Indicator, IndicatorResult, IndicatorSource, RawIndicator, Status } from "@/lib/marking";

const CS = "https://www.gov.uk/government/publications/success-profiles/success-profiles-civil-service-behaviours";
const CS_STRENGTHS = "https://www.gov.uk/government/publications/success-profiles/success-profiles-strengths";
const UCAS = "https://www.ucas.com/applying/applying-to-university/writing-your-personal-statement/how-to-write-your-personal-statement";
const MC = "https://managementconsulted.com/hirevue-interview/";
const IG = "https://blog.theinterviewguys.com/morgan-stanley-hirevue-questions/";
const CA = "https://icaew.com/learning-and-development/job-essential-skills/employability-skills/commercial-awareness";
const TECH = "https://careers.northeastern.edu/resources/interview-type-technical/";

const official = (id: string, text: string, quote: string, url = CS): Indicator => ({ id, text, source: "official", quote, url });
const reported = (id: string, text: string, url: string): Indicator => ({ id, text, source: "reported", url });

const STAR = official("star", "Sets the scene, shows what you did and how, and gives the outcome", "set the scene, show what and how you did and the overall outcome");
const OWN = reported("own-part", "Says what you personally did, not only what the team did", MC);
const RESULT = reported("result", "Gives a result, with a number or a clear measure where you can", MC);
const SPECIFIC = reported("specific", "Is specific to a real example or to this employer, not general", IG);
const OWN_STORY = reported("own-story", "Links the reason to your own experience or interests, not to prestige", IG);
const NAMES_ROLE = reported("names-role", "Names the specific role, programme or team and what draws you to it", IG);

// Official behaviours at entry grades (AA and AO), grouped by the question theme they fit. `quote` is as published.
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
const GAPS = official("cs-learn-gaps", "Identifies gaps in your skills and makes a plan to develop them", "identify gaps in your skills and knowledge and make plans of how to develop these");
const FEEDBACK = official("cs-learn-feedback", "Listens to feedback and acts on it", "listen to and act on feedback from colleagues to find areas you can develop");
const LEARN = [GAPS, FEEDBACK, official("cs-learn-share", "Learns new procedures and helps colleagues to do the same", "learn new procedures and help colleagues to do the same")];
const ACCOUNTABLE = official("cs-own-accountable", "Takes personal accountability for your part", "show enthusiasm for your work and take personal accountability for your role");
const PREVENT = official("cs-wrong-prevent", "Identifies the problem, reports it and offers solutions", "act to prevent problems by identifying issues, reporting them and providing solutions");
const WENT_WRONG = [ACCOUNTABLE, FEEDBACK, PREVENT];
const TIME = official("cs-org-time", "Plans, organises and manages your own time to deliver quality work", "plan, organise and manage your own time to deliver a high quality service");
const PACE = official("cs-org-pace", "Works with focus and pace to get the job done on time and to a high standard", "always work with focus and pace to get the job done on time and to a high standard");
const UPDATE = official("cs-org-update", "Keeps managers and others updated on progress", "keep managers and stakeholders updated on how work is progressing");
const ORGANISE = [TIME, PACE, UPDATE];
const HELP = official("cs-eth-help", "Asks for help or checks with the right person", "ask for help when needed and support others when the opportunity arises");
const HONEST = official("cs-eth-honest", "Is honest and truthful about what happened and what you think", "remain honest and truthful when explaining opinions");
const POLICY = official("cs-eth-policy", "Follows the policies, procedures and rules that apply", "follow the relevant policies, procedures and rules that apply to the job");

const COMPETENCY_THEMES = [WORK_TOGETHER, DECIDE, LEARN, WENT_WRONG, ORGANISE];

const ETHICS_THEMES: Indicator[][] = [
  [PREVENT, HELP, official("cs-eth-fair", "Acts in a fair, inclusive and respectful way towards others", "act in a fair, inclusive and respectful way when dealing with others")],
  [ACCOUNTABLE, HONEST, STAR],
  [POLICY, HONEST, HELP],
  [POLICY, UPDATE, TIME],
  [
    official("cs-eth-consequences", "Considers the wider consequences of your own actions", "demonstrate consideration of the wider consequences of own actions"),
    official("cs-eth-customers", "Understands what customers need and expect", "gain a clear understanding of customers' needs and expectations"),
    official("cs-eth-diverse", "Considers the varied impact on people with different needs", "consider the varied impact your work could have on individuals with different needs and from other backgrounds"),
  ],
];

// Civil Service strengths framework: a strength is something you do well, enjoy and do often.
const S_PERFORM = official("st-perform", "Says what you do well, with something that shows it", "you can perform an activity/behaviour to a high level of capability", CS_STRENGTHS);
const S_ENGAGE = official("st-engage", "Says what you enjoy or feel energised doing", "you feel motivated, enthused and empowered when doing the activity", CS_STRENGTHS);
const S_USE = official("st-use", "Says what you do regularly, not once", "you do the activity regularly and as often as possible", CS_STRENGTHS);
const STRENGTHS_THEMES: Indicator[][] = [
  [S_ENGAGE, S_USE, S_PERFORM],
  [S_ENGAGE, S_USE, SPECIFIC],
  [S_PERFORM, SPECIFIC, FEEDBACK],
  [GAPS, FEEDBACK, SPECIFIC],
  [S_ENGAGE, S_USE, FEEDBACK],
];

// Commercial awareness: understanding how an organisation works and the wider environment around it.
const CA_ENV = reported("ca-environment", "Links it to the wider world the employer works in: customers, competitors, suppliers, the economy", CA);
const CA_RESEARCH = reported("ca-research", "Shows you have researched this employer and its sector", CA);
const CA_OPINION = reported("ca-opinion", "Gives your own opinion and backs it with evidence", CA);
const CA_CUSTOMERS = reported("ca-customers", "Says who the employer's customers or clients are and what they need", CA);
const CA_COMPETITORS = reported("ca-competitors", "Names competitors and what sets this employer apart", CA);
const COMMERCIAL_THEMES: Indicator[][] = [
  [CA_OPINION, CA_ENV, SPECIFIC],
  [CA_ENV, CA_OPINION, CA_RESEARCH],
  [CA_CUSTOMERS, CA_RESEARCH, SPECIFIC],
  [CA_COMPETITORS, CA_RESEARCH, CA_OPINION],
  [CA_ENV, CA_OPINION, CA_RESEARCH],
];

// Technical answers at school-leaver level: how you think matters as much as the answer.
const T_ALOUD = reported("tech-aloud", "Explains your thinking step by step, out loud", TECH);
const T_CLARIFY = reported("tech-clarify", "Checks you have understood the problem or states your assumptions", TECH);
const T_PLAIN = reported("tech-plain", "Uses plain, accurate words that someone new to it could follow", TECH);
const T_TRADEOFF = reported("tech-tradeoff", "Says what you would try if the first idea did not work", TECH);
const TECHNICAL_THEMES: Indicator[][] = [
  [T_PLAIN, SPECIFIC, T_ALOUD],
  [SPECIFIC, OWN, RESULT],
  [T_CLARIFY, T_ALOUD, T_TRADEOFF],
  [CA_RESEARCH, T_PLAIN, SPECIFIC],
  [SPECIFIC, OWN, GAPS],
];

// Motivation: UCAS asks applicants why they want the course, how their studies prepared them and what they have done outside
// education to prepare and why it was useful. Employers add: be specific about the role.
const WORK_AND_STUDY = reported("ap-route", "Explains why learning while you work suits you", IG);
const PREPARED = official("ucas-prepare", "Says what you have done outside lessons to prepare, and why it was useful", "What else have you done to prepare outside of education, and why are these experiences useful?", UCAS);
const FUTURE = official("ucas-future", "Links your future plans to why this role fits them", "future plans and why the course fits them", UCAS);
const MOTIVATION_THEMES: Indicator[][] = [
  [WORK_AND_STUDY, OWN_STORY, SPECIFIC],
  [NAMES_ROLE, OWN_STORY, SPECIFIC],
  [PREPARED, SPECIFIC, OWN],
  [TIME, HELP, SPECIFIC],
  [FUTURE, NAMES_ROLE, SPECIFIC],
];

export type AnchorContext = { values?: string[] };

/** One indicator for an employer's own published values, added whenever an employer is chosen. */
const valuesIndicator = (values: string[]): Indicator => ({
  id: "emp-values",
  text: `Shows one of the employer's own values (${values.slice(0, 4).join(", ")})`,
  source: "official",
  quote: values.slice(0, 4).join("; "),
  url: "",
});

/** The indicators an answer is marked against, for the stage, the position of the question and (if chosen) the employer. */
export function anchorsFor(stage: Stage, index: number, ctx: AnchorContext = {}): Indicator[] {
  const i = Math.max(0, Math.min(index, 4));
  let base: Indicator[];
  switch (stage) {
    case "competency":
      base = [STAR, ...COMPETENCY_THEMES[i], OWN, RESULT];
      break;
    case "ethics":
      base = [...ETHICS_THEMES[i], SPECIFIC];
      break;
    case "motivation":
      base = MOTIVATION_THEMES[i];
      break;
    case "strengths":
      base = STRENGTHS_THEMES[i];
      break;
    case "commercial":
      base = COMMERCIAL_THEMES[i];
      break;
    case "technical":
      base = TECHNICAL_THEMES[i];
      break;
  }
  const withValues = ctx.values && ctx.values.length > 0 && stage !== "technical" && stage !== "commercial";
  return withValues ? [...base, valuesIndicator(ctx.values!)] : base;
}

type TurnShape = { score: number; indicators?: unknown };
/** Replace the model's scores with ones worked out from the verified indicators, so the same evidence always gives the same mark. */
export function applyIndicators<T extends TurnShape>(out: { overall: number; turns: T[] }, turns: { answer: string }[], stage: Stage, raw: (RawIndicator[] | undefined)[], ctx: AnchorContext = {}) {
  const resolved = turns.map((t, i) => resolveIndicators(anchorsFor(stage, i, ctx), raw[i], t.answer));
  const scored = out.turns.map((t, i) => ({ ...t, indicators: resolved[i], score: Math.round(indicatorShare(resolved[i]) * 10) }));
  const overall = scored.length ? Math.round((scored.reduce((s, t) => s + t.score, 0) / scored.length) * 10) : 0;
  return { ...out, overall, turns: scored };
}
