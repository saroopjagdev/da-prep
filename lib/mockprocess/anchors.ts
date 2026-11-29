// What each stage of a mock employer process is marked against. Interview and video stages use the employer's own published
// framework (its values or behaviours, from our research of the employer) plus answer structure. Assessment-centre exercises
// use the criteria university careers services name for each exercise type: case studies (key issues, analysis, a justified
// recommendation), presentations (a clear message, time, questions under pressure), group exercises (teamwork, listening,
// not dominating, priorities), and in-tray exercises (priorities, organising, written communication, explaining your
// reasoning). Sources are for our records and not shown on the site. Engine: lib/marking.ts.
import { indicatorShare, resolveIndicators, type Indicator, type RawIndicator } from "@/lib/marking";

const YORK = "https://www.york.ac.uk/students/work-volunteering-careers/apply-interview/assessment-centres/";
const CS = "https://www.gov.uk/government/publications/success-profiles/success-profiles-civil-service-behaviours";
const MC = "https://managementconsulted.com/hirevue-interview/";
const IG = "https://blog.theinterviewguys.com/morgan-stanley-hirevue-questions/";

const york = (id: string, text: string, quote: string): Indicator => ({ id, text, source: "official", quote, url: YORK });
const reported = (id: string, text: string, url: string): Indicator => ({ id, text, source: "reported", url });

const STAR: Indicator = { id: "star", text: "Sets the scene, shows what you did and how, and gives the outcome", source: "official", quote: "set the scene, show what and how you did and the overall outcome", url: CS };
const OWN = reported("own-part", "Says what you personally did, not only what the team did", MC);
const RESULT = reported("result", "Gives a result, with a number or a clear measure where you can", MC);
const SPECIFIC = reported("specific", "Is specific to a real example or to this employer, not general", IG);

export type ExerciseKind = "case" | "presentation" | "qanda" | "group" | "inbox" | "general";

/** Which kind of exercise a stage is, from its name. */
export function exerciseKind(stageName: string): ExerciseKind {
  const n = stageName.toLowerCase();
  if (/assessor question|questions from/.test(n)) return "qanda";
  if (/presentation|present\b/.test(n)) return "presentation";
  if (/group|discussion/.test(n)) return "group";
  if (/in-?tray|e-?tray|inbox|email|written/.test(n)) return "inbox";
  if (/case|analysis|analyse|task|exercise/.test(n)) return "case";
  return "general";
}

const EXERCISE: Record<Exclude<ExerciseKind, "general">, Indicator[]> = {
  qanda: [
    york("ex-direct", "Answers the question that was asked, directly", "ability to respond to questions"),
    york("ex-justify", "Gives reasons for your choices", "how you justify your recommendations"),
    reported("ex-honest", "Is honest about weak points and says what you would do about them", IG),
  ],
  case: [
    york("ex-issues", "Identifies the key issues in the information given", "identifying key issues"),
    york("ex-analysis", "Uses the information to support each point, with logical reasoning", "analytical thinking"),
    york("ex-assume", "States your assumptions and what the information does not tell you", "your approach"),
    york("ex-recommend", "Gives a clear recommendation and justifies it", "how you justify your recommendations"),
  ],
  presentation: [
    york("ex-clear", "Makes the main message clear and easy to follow", "communication"),
    reported("ex-structure", "Has a clear opening, main points and a conclusion", IG),
    york("ex-time", "Fits the time you were given", "time management"),
    york("ex-questions", "Responds to questions calmly and directly", "ability to respond to questions"),
  ],
  group: [
    york("ex-team", "Works with the group and builds on others' ideas", "team work"),
    york("ex-notdominate", "Contributes without trying to dominate", "contributing without trying to dominate"),
    york("ex-listen", "Listens and expresses ideas clearly", "listening, expressing ideas clearly, persuasion"),
    york("ex-priorities", "Sets goals and priorities for the group", "setting goals and priorities"),
  ],
  inbox: [
    york("ex-prioritise", "Puts the items in a sensible order of priority", "Decide quickly what is the most important"),
    york("ex-organise", "Organises the work and manages the time available", "Organising"),
    york("ex-rationale", "Explains the reasons behind your approach", "explain the rationale behind your approach"),
    york("ex-written", "Writes clearly and appropriately for each reader", "Written communication"),
  ],
};

const GENERAL_EXERCISE: Indicator[] = EXERCISE.case;

export type MockContext = { mode: "video" | "interview" | "exercise"; stageName: string; framework: { items: string[] } };

/** The indicators an answer in this stage is marked against. */
export function mockAnchors(ctx: MockContext): Indicator[] {
  const fw: Indicator[] = ctx.framework.items.slice(0, 4).map((item, i) => ({ id: `fw-${i}`, text: `Shows ${item}`, source: "official", quote: item, url: "" }));
  if (ctx.mode === "exercise") {
    const k = exerciseKind(ctx.stageName);
    return [...(k === "general" ? GENERAL_EXERCISE : EXERCISE[k]), ...fw.slice(0, 1)];
  }
  return [STAR, OWN, RESULT, SPECIFIC, ...fw.slice(0, 2)];
}

/** Replace the model's numbers with ones worked out from the verified indicators. */
export function applyMockIndicators<T extends { score: number; indicators?: unknown }>(out: { overall: number; turns: T[] }, ctx: MockContext, answers: string[], raw: (RawIndicator[] | undefined)[]) {
  const anchors = mockAnchors(ctx);
  const turns = out.turns.map((t, i) => {
    const indicators = resolveIndicators(anchors, raw[i], answers[i] ?? "");
    return { ...t, indicators, score: Math.round(indicatorShare(indicators) * 10) };
  });
  const overall = turns.length ? Math.round((turns.reduce((s, t) => s + t.score, 0) / turns.length) * 10) : 0;
  return { ...out, overall, turns };
}
