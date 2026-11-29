// What written work (personal statements, application answers, cover letters and CVs) is marked against. OFFICIAL indicators
// come from UCAS's published guidance: the three personal statement questions and what to avoid, how to write a cover letter,
// and how to write a CV, plus the Civil Service guidance that application forms ask for written examples (STAR). Objective
// items (length, word limit, unnecessary personal details) are decided by code, not by the model. Sources are for our
// records only and are not shown on the site. The engine is in lib/marking.ts; research in docs/research/21-interview-marking.md.
import { indicatorShare, resolveIndicators, type AutoResult, type Indicator, type RawIndicator } from "@/lib/marking";

const PS = "https://www.ucas.com/applying/applying-to-university/writing-your-personal-statement/how-to-write-your-personal-statement";
const CL = "https://www.ucas.com/careers-advice/how-to-write-a-cover-letter";
const CV = "https://www.ucas.com/careers-advice/how-to-write-a-cv";
const CS = "https://www.gov.uk/government/publications/success-profiles/success-profiles-civil-service-behaviours";
const MC = "https://managementconsulted.com/hirevue-interview/";
const IG = "https://blog.theinterviewguys.com/morgan-stanley-hirevue-questions/";

const official = (id: string, text: string, quote: string, url: string, extra: Partial<Indicator> = {}): Indicator => ({ id, text, source: "official", quote, url, ...extra });
const reported = (id: string, text: string, url: string, extra: Partial<Indicator> = {}): Indicator => ({ id, text, source: "reported", url, ...extra });

export type WrittenKind = "statement" | "answer" | "cover" | "cv";
export type WrittenContext = { values?: string[]; hasQuestion?: boolean; wordLimit?: number; wordCount?: number; hasTailoring?: boolean };

const STAR = official("star", "Sets the scene, shows what you did and how, and gives the outcome", "set the scene, show what and how you did and the overall outcome", CS);
const OWN = reported("own-part", "Says what you personally did, not only what the team did", MC);
const RESULT = reported("result", "Gives a result, with a number or a clear measure where you can", MC);
const SPECIFIC = reported("specific", "Gives specific evidence rather than general claims", IG);

const STATEMENT: Indicator[] = [
  official("ps-why", "Explains why you want this role or subject, with real interest and knowledge", "Why do you want to study this course or subject?", PS),
  official("ps-prepared", "Shows how your studies and skills have prepared you", "How have your qualifications and studies helped you to prepare for this course or subject?", PS),
  official("ps-outside", "Shows what you have done outside lessons to prepare, and why it was useful", "What else have you done to prepare outside of education, and why are these experiences useful?", PS),
  SPECIFIC,
  official("ps-honest", "Makes claims you could talk about at an interview, with no exaggeration", "exaggeration, since you may be asked to expand in an interview", PS),
  official("ps-no-repeat", "Does not repeat the same point in different places", "avoid repeating yourself across the three questions", PS),
];

const COVER: Indicator[] = [
  official("cl-role", "Names the role you are applying for", "state the role you are applying for", CL),
  official("cl-skills", "Ties your achievements to the skills in the job description", "key skills or knowledge that have been set out in the job description", CL),
  official("cl-not-cv", "Adds to your CV rather than repeating it word for word", "Don't just repeat your CV word for word", CL),
  official("cl-why-org", "Shows research and real interest in the organisation", "show research and genuine interest", CL),
  official("cl-numbers", "Uses numbers or specifics where possible", "Include stats where possible", CL),
  official("cl-close", "Ends with a short conclusion that repeats the key points", "a short, punchy conclusion reiterating some of the key aspects", CL),
  official("cl-length", "Is about one side of A4 (roughly 250 to 400 words)", "roughly one side of A4", CL),
];

const ANSWER: Indicator[] = [STAR, OWN, RESULT, SPECIFIC];

const CV_ANCHORS: Indicator[] = [
  official("cv-length", "Fits on two sides of A4 or fewer", "keep it to two sides of A4", CV),
  official("cv-sections", "Has clear sections: introduction, education, experience, skills and interests", "contact details, an introduction, work experience, education, other achievements and skills, and hobbies", CV),
  official("cv-education", "Lists qualifications with grades, achieved or predicted", "work experience and qualifications will usually be the deciding factor", CV),
  reported("cv-evidence", "Shows what you did and the result, not only duties", MC),
  reported("cv-bullets", "Starts bullets with action words and keeps them specific", MC),
  official("cv-fit", "Shows why you would be a good fit for the role", "demonstrate why you'd be a good fit for the role", CV),
  official("cv-tailored", "Is tailored to the job description", "tailor the CV to the job description", CV),
  reported("cv-polish", "Has no spelling, grammar or layout slips", CV, { noEvidence: true }),
  reported("cv-personal", "Leaves out personal details employers do not need, such as age, photo or marital status", CV, { noEvidence: true }),
];

const valuesIndicator = (values: string[]): Indicator => ({
  id: "emp-values",
  text: `Shows one of the employer's own values (${values.slice(0, 4).join(", ")})`,
  source: "official",
  quote: values.slice(0, 4).join("; "),
  url: "",
});

/** The indicators a piece of written work is marked against. */
export function anchorsForWritten(kind: WrittenKind, ctx: WrittenContext = {}): Indicator[] {
  let base: Indicator[];
  switch (kind) {
    case "statement":
      base = STATEMENT;
      break;
    case "cover":
      base = COVER;
      break;
    case "answer":
      base = [...ANSWER, ...(ctx.hasQuestion ? [reported("ans-question", "Answers the question that was asked", MC)] : []), ...(ctx.wordLimit ? [reported("ans-limit", "Stays within the word limit", MC)] : [])];
      break;
    case "cv":
      base = CV_ANCHORS.filter((a) => a.id !== "cv-tailored" || ctx.hasTailoring);
      break;
  }
  const withValues = ctx.values && ctx.values.length > 0 && kind !== "cv";
  return withValues ? [...base, valuesIndicator(ctx.values!)] : base;
}

const PERSONAL = /\b(date of birth|d\.?o\.?b\.?|marital status|married|single|nationality|age:|photo(graph)?)\b/i;

/** Indicators decided by code alone. */
export function autoFor(kind: WrittenKind, text: string, ctx: WrittenContext = {}): Record<string, AutoResult> {
  const words = ctx.wordCount ?? text.split(/\s+/).filter(Boolean).length;
  const out: Record<string, AutoResult> = {};
  if (kind === "cv") {
    out["cv-length"] = { status: words <= 800 ? "shown" : words <= 1000 ? "partly" : "not", evidence: `${words} words` };
    out["cv-personal"] = PERSONAL.test(text) ? { status: "not", evidence: "" } : { status: "shown", evidence: "None found" };
  }
  if (kind === "cover") out["cl-length"] = { status: words >= 250 && words <= 400 ? "shown" : words >= 180 && words <= 500 ? "partly" : "not", evidence: `${words} words` };
  if (kind === "answer" && ctx.wordLimit) out["ans-limit"] = { status: words <= ctx.wordLimit ? "shown" : "not", evidence: `${words} of ${ctx.wordLimit} words` };
  return out;
}

/** Mark a piece of written work: the verified indicators and a 0 to 100 score worked out from them. */
export function markWritten(kind: WrittenKind, text: string, raw: RawIndicator[] | undefined, ctx: WrittenContext = {}) {
  const indicators = resolveIndicators(anchorsForWritten(kind, ctx), raw, text, autoFor(kind, text, ctx));
  return { indicators, score: Math.round(indicatorShare(indicators) * 100) };
}
