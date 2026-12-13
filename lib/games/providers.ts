// The test providers whose game-based assessments employers use, and which practice games match each one. This is the
// entry point of the games area: provider first, then the employers that use it, then the games. Games are original
// practice versions of publicly described task types (see lib/games/catalog.ts), never a provider's own tasks.
import type { Confidence } from "@/lib/firms/types";

export type Provider = {
  id: string;
  name: string;
  /** One line for cards. */
  summary: string;
  /** What is publicly known about it, each a plain sentence. */
  whatWeKnow: string[];
  /** Shown as a note when the provider's own tasks cannot be replicated. */
  caution?: string;
  /** Matches a stage's or firm's own text that names this provider. */
  match: RegExp;
  /** Practice games, in the order to show them. Ids from lib/games/catalog.ts. */
  gameIds: string[];
  confidence: Confidence;
  sources: string[];
  /** Page title written for what people search for. Falls back to a generic one. */
  seoTitle?: string;
  /** Plain questions people ask, answered only from what is published; says so where something is not. No FAQ markup (Google withdrew it). */
  faqs?: { q: string; a: string }[];
  /** The date the sources for this page were last read, YYYY-MM-DD. */
  checked: string;
};

/** Advice that is true whichever provider it is, taken from employers' own candidate guidance. */
export const PREPARE_GENERAL = [
  "Do it in a quiet place where nobody will interrupt you, with a stable connection and a laptop or computer if the invitation allows (some tasks are described as laptop-with-mouse tasks).",
  "Read the instructions on each screen before you start. Most game-based assessments begin with a few warm-up items so you can get used to the format.",
  "Answer honestly and instinctively. Where there is no right answer, a profile built from how you really work is what the employer is trying to see.",
  "Check your invitation email for the time limit and anything the employer says about preparation. Where an employer says no preparation is needed, take it at its word.",
  "If you are disabled, neurodivergent or need adjustments, tell the employer before the stage. Employers such as Forvis Mazars say they welcome these requests and ask you to get in touch early.",
] as const;

const OXFORD = "https://www.careers.ox.ac.uk/node/2281861";
const SHORES = "https://help.arcticshores.com/hc/en-gb/articles/35868604027537-The-Arctic-Shores-Task-Based-Assesment-An-Overview";
const PAT = "https://www.practiceaptitudetests.com/testing-publishers/arctic-shores/";
const HV = "https://graduatesfirst.com/hirevue-practice-video-interviews-games";
const TJ = "https://targetjobs.co.uk/careers-advice/cvs-applications-and-tests/graduate-job-hunters-guide-game-based-assessment";
const GRAD = "https://www.gradcracker.com/career-centre/4/online-tests/527/gamification-in-graduate-recruitment";
const GT = "https://www.grantthornton.co.uk/careers/early-careers/employability-hub/our-application-process/";
const MAZARS_EARLY = "https://careers-uk.forvismazars.com/early-careers/selection-process/";
const MAZARS_FAQ = "https://careers-uk.forvismazars.com/faqs/";
const NEUROSIGHT = "https://www.neurosight.io/";
const TJ_MAZARS = "https://targetjobs.co.uk/organisations/forvis-mazars";
const AON_FAQ = "https://www.aon.com/en/capabilities/talent-and-rewards/prepare-for-your-online-assessment";
const AON_PRESS = "https://hrreview.co.uk/hr-news/supplier-news/new-gamified-ability-tests-are-the-first-to-appeal-to-both-recruiters-and-candidates/110796";

export const GENERAL_ID = "general";

export const PROVIDERS: Provider[] = [
  {
    id: "arctic-shores",
    name: "Arctic Shores",
    summary: "Short game-like tasks that build a picture of how you work, not a right-or-wrong score.",
    whatWeKnow: [
      "Candidates play a set of short game-like tasks, usually on a laptop with a mouse or trackpad. Sources disagree on how many: up to nine or ten is commonly reported, and the employer can configure it.",
      "Commonly described tasks include a balloon-pumping risk task, reacting to shapes, and remembering sequences. Arctic Shores says candidates do up to nine tasks and names none of them, so the list comes from candidate reports and some of these tasks are not replicated here.",
      "Results are reported as trait profiles compared with a group and with an employer-set benchmark, not as a score out of a total.",
      "Airbus names Arctic Shores on its own page. For other employers it is reported by candidates or prep sites only.",
    ],
    match: /arctic shores/i,
    gameIds: ["balloon", "direction", "tickets", "night-day", "security", "sequence", "order", "token-search", "balance"],
    confidence: "multiple-candidate-reports",
    sources: [SHORES, PAT, TJ],
    checked: "2026-11-20",
    seoTitle: "Arctic Shores assessment: the games, how they are scored and how to practise",
    faqs: [
      {
        q: "What is the Arctic Shores assessment?",
        a: "A set of short game-like tasks, usually played on a laptop, that employers use to build a picture of how you work. It is not an exam with right and wrong answers.",
      },
      {
        q: "Is there a pass mark or a score out of a total?",
        a: "Reports describe results as trait profiles compared with a group and with a benchmark the employer sets, so there is no single total to maximise. We have not found the exact benchmark for any employer.",
      },
      {
        q: "How many tasks are there and how long does it take?",
        a: "Sources disagree: up to nine or ten tasks is commonly reported, and the employer can configure it. Check the time in your invitation rather than relying on a figure from a prep site.",
      },
      {
        q: "Which Arctic Shores games can I practise here?",
        a: "Our balloon, direction, tickets, security and block sequence games are original practice versions of task types people commonly describe. Arctic Shores names none of its tasks on its own site, so these are built from what candidates describe, and nothing here is the real thing.",
      },
      {
        q: "Which employers use Arctic Shores?",
        a: "Airbus names it on its own page. For others it is reported by candidates or prep sites only, so treat those as unconfirmed until your invitation says so.",
      },
    ],
  },
  {
    id: "pymetrics",
    name: "Pymetrics (Harver)",
    summary: "A set of short games drawn from cognitive science, compared against a profile.",
    whatWeKnow: [
      "University careers services and prep sites describe a set of short games. They include a balloon risk game, a card game, a tower planning game, digit span, keypresses and a money exchange with a computer partner.",
      "Most are described as having no right or wrong answers: your pattern of choices is compared with a profile. Sources differ on the exact number of games and traits.",
      "Pymetrics is now part of Harver. Employers are reported to have used it in earlier cycles, and some candidates describe other providers' games as 'Pymetrics-style'.",
    ],
    match: /pymetrics|harver/i,
    gameIds: ["balloon", "cards", "tower", "digit-span", "keypress", "money-exchange-1", "money-exchange-2", "easy-or-hard", "stop", "arrows", "lengths", "faces"],
    confidence: "multiple-candidate-reports",
    sources: [OXFORD, TJ],
    checked: "2026-11-20",
    seoTitle: "Pymetrics (Harver) games: what they are and how to practise",
    faqs: [
      {
        q: "What are the Pymetrics games?",
        a: "University careers services and prep sites describe a set of short games: a balloon risk game, a card game, a tower planning game, digit span, keypresses and a money exchange with a computer partner. Sources differ on the exact number and traits measured.",
      },
      {
        q: "Are there right and wrong answers?",
        a: "Most of the games are described as having none. Your pattern of choices is compared with a profile, so there is no mark to chase and cramming does not help.",
      },
      {
        q: "Is Pymetrics still used?",
        a: "It is now part of Harver. Employers are reported to have used it in earlier cycles, and some candidates call other providers' games 'Pymetrics-style', so check your invitation for the real provider.",
      },
      {
        q: "Can I practise the games?",
        a: "Yes, with original practice versions of these task types below. They are not Pymetrics' own games and are not scored the way it scores them.",
      },
    ],
  },
  {
    id: "hirevue-games",
    name: "HireVue games",
    summary: "Short memory and attention games, often alongside a video interview.",
    whatWeKnow: [
      "Candidates describe short memory and attention games delivered through HireVue, before or alongside the video interview.",
      "Described examples are Flashback (is this shape the same as the one just before?) with a 3-minute limit, and Digitspan (remember sequences of digits).",
      "The games are described as adaptive, with no fixed target score: answer as many as you can as it gets harder.",
      "Santander's own page describes online scenario gamification with cognitive and conscientiousness games; BAE Systems candidates report a shape-matching game, a maths game and an image-choice game.",
    ],
    match: /hirevue|santander|\bbae\b/i,
    gameIds: ["flashback", "digit-span", "numerosity", "shapedance", "pathfinder", "puzzlepicture", "singularity", "e-motions", "disconumbers", "portrait", "teamchat", "stop"],
    confidence: "multiple-candidate-reports",
    sources: [HV, TJ],
    checked: "2026-11-20",
    seoTitle: "HireVue games: Flashback, Digitspan and other tasks, and how to practise",
    faqs: [
      {
        q: "What games does HireVue use?",
        a: "Candidates describe short memory and attention games delivered through HireVue: Flashback (is this shape the same as the one just before?) with a 3-minute limit, and Digitspan (remember sequences of digits).",
      },
      {
        q: "Is there a target score?",
        a: "They are described as adaptive with no fixed target: answer as many as you can as it gets harder. Santander's own page describes online scenario gamification with cognitive and conscientiousness games.",
      },
      {
        q: "Are the games part of the video interview?",
        a: "They are reported as coming before or alongside the video interview, as a separate stage. Check the order in your own invitation.",
      },
      {
        q: "Can I practise the HireVue games?",
        a: "You can try original practice versions of the commonly described tasks below. They are not HireVue's, and an employer's configuration may differ.",
      },
    ],
  },
  {
    id: "aon",
    name: "Aon (cut-e)",
    summary: "Aon's own page lists the tests, their timings and their task counts, offers practice tasks, and says each test has a feedback report.",
    whatWeKnow: [
      "Aon's page for people taking its assessments lists each test with its time. switchChallenge is deductive reasoning in 6 minutes: you work out the right 4-digit sequence to get a result, and finish as many tasks as you can. Aon gives no number of tasks for it.",
      "The same page gives the reasoning tests as numerical (12 minutes, 37 tasks), verbal (12 minutes, 49 tasks), inductive reasoning (5 minutes, 20 tasks) and mechanical reasoning (15 minutes, 24 tasks). The game-style tests it names are gridChallenge (working memory), motionChallenge (complex planning), digitChallenge (numeracy), gapChallenge (deductive-logical thinking) and chatAssess (a gamified situational judgement test).",
      "Aon says you need only a computer with a browser and an internet connection, that there is no time limit on the explanation and example screens before each test, and that in most cases there are no more than five tests. A test cannot be paused once it starts.",
      "Aon offers ten practice-task PDFs and screencast videos for its tests. It says each test has a feedback report and that the employer decides whether you see it. It says retests are often performed, for example at interview stage, and that data is normally deleted after 12 months.",
      "If you need an adjustment, such as a screen magnifier or extra time for dyslexia, Aon asks you to contact the employer or test provider.",
    ],
    match: /switch ?challenge|\baon\b|cut-e/i,
    gameIds: ["switch", "grid-challenge", "digit-challenge", "motion"],
    confidence: "official",
    sources: [AON_FAQ, AON_PRESS],
    checked: "2026-12-13",
    seoTitle: "Aon (cut-e) tests: switchChallenge, scales and gamified games, with timings and how to practise",
    faqs: [
      {
        q: "What is Aon's switchChallenge?",
        a: "A deductive reasoning test that Aon lists at 6 minutes. You identify the right 4-digit sequence to get the required result and finish as many tasks as you can. Aon's page gives no task count. Some prep sites say 3 minutes, so rely on your invitation.",
      },
      {
        q: "What is cut-e?",
        a: "cut-e is the former name of Aon's assessment solutions business. Aon's page for test takers says 'Aon's Assessment Solutions (formerly cut-e)', and its scales tests (numerical, verbal, inductive and others) are the non-game family.",
      },
      {
        q: "How long are the numerical and verbal tests?",
        a: "Aon lists scales numerical at 12 minutes and 37 tasks, and scales verbal at 12 minutes and 49 tasks, with the instruction to finish as many as you can. Your employer chooses which tests you get, so check your invitation.",
      },
      {
        q: "Does Aon offer practice?",
        a: "Yes. Aon's page has practice-task PDFs and screencast videos, and each test starts with explanation and example screens that have no time limit.",
      },
      {
        q: "Will I see my results?",
        a: "Each Aon test has a feedback report. Whether you receive it is up to the employer, which Aon says ideally makes it available to you.",
      },
      {
        q: "Can I retake an Aon test?",
        a: "Aon says retests are often performed, for example at interview stage to confirm a result. Whether you can apply again is the employer's rule, so check its page.",
      },
      {
        q: "Can I practise Aon's games here?",
        a: "We have a simplified multiple-choice switch puzzle with the 6-minute timing, and practice versions of the grid, digit and motion task types. None of it is Aon's own material, so use Aon's practice tasks as well.",
      },
    ],
  },
  {
    id: "neurosight",
    name: "Neurosight",
    summary: "A five-minute strengths assessment that Neurosight builds for each employer. Grant Thornton and Forvis Mazars use it.",
    whatWeKnow: [
      "Neurosight is a London company that builds a short online assessment for each employer. Grant Thornton and Forvis Mazars use it for their early-careers applications.",
      "It takes about five minutes. It starts with a few warm-up questions, it adapts to you as you answer, and Forvis Mazars says it is not timed.",
      "It is a strengths assessment, so there are no right answers to learn. Neurosight says it looks at how you reach each decision, not only the answer you give.",
      "Afterwards you get a personal report. Forvis Mazars says it names your top two strengths and one area to develop. Grant Thornton says it lists your top strengths with advice on using them.",
      "Because each assessment is built for the employer, there is no single task list. What you see depends on the firm. Neurosight also names Virgin Media O2, Cognizant, Worldpay, Sellafield, Amey, Autotrader, the NHS and law firms such as Fieldfisher and Mishcon de Reya as customers.",
    ],
    caution:
      "There is no Neurosight practice test to copy, because each assessment is built for the employer. The games here are quick attention and memory tasks that get you used to short screens. They are not Neurosight's.",
    match: /neurosight/i,
    gameIds: ["flashback", "stop", "digit-span"],
    confidence: "official",
    sources: [GT, MAZARS_EARLY, MAZARS_FAQ, NEUROSIGHT, TJ_MAZARS],
    checked: "2026-12-13",
    seoTitle: "Neurosight assessment: what it is, how long it takes and how to practise",
    faqs: [
      {
        q: "What is the Neurosight assessment?",
        a: "A five-minute online strengths assessment. Neurosight builds each one for the employer, and Grant Thornton and Forvis Mazars use it early in their graduate and apprenticeship applications. It measures the strengths that drive high performance at that firm, and it looks at how you decide, not only what you answer.",
      },
      {
        q: "How long does the Neurosight test take?",
        a: "About five minutes. Forvis Mazars says about five and Grant Thornton says under five. Forvis Mazars also says it is not timed. Do it somewhere quiet, with ten minutes free so a slow start does not matter.",
      },
      {
        q: "Can you practise for Neurosight, and does it need preparation?",
        a: "No preparation is needed. Forvis Mazars says to be yourself, read the instructions and answer honestly and instinctively, and it opens with a few warm-up questions. There is no Neurosight practice test, because each assessment is built for the employer. The games below are quick attention and memory tasks to get you used to short screens.",
      },
      {
        q: "Is there a Neurosight pass mark?",
        a: "Neither firm publishes one. Forvis Mazars says responses are scored by rule-based algorithms, not by a person. TargetJobs says you must succeed in both the application and the assessment to be invited to interview, so treat it as a real stage.",
      },
      {
        q: "Do you get feedback after it?",
        a: "Yes. Forvis Mazars says you get a personal report with your top two strengths and one area to develop. Grant Thornton says you get your top strengths with advice on using them.",
      },
      {
        q: "I am neurodivergent or need adjustments. What should I do?",
        a: "Ask before the stage. Forvis Mazars says the assessment adapts to differences in decision-making style and that you can ask for reasonable adjustments at any point, though it does not give extra time. Grant Thornton asks you to contact your recruiter with questions.",
      },
      {
        q: "Can I retake it?",
        a: "Forvis Mazars lets you apply once per academic year (September to August). Ask the firm about retakes if something goes wrong on the day, such as a technical fault.",
      },
      {
        q: "Which employers use Neurosight?",
        a: "Grant Thornton and Forvis Mazars name it on their own pages. Neurosight also lists Virgin Media O2, Cognizant, Worldpay, the NHS, Sellafield, Amey, Autotrader Group, Fieldfisher, Mishcon de Reya and Womble Bond Dickinson as customers. The list further down shows the employer guides on this site that mention it.",
      },
    ],
  },
  {
    id: GENERAL_ID,
    name: "Other game-based assessments",
    summary: "Employers that say 'games' or 'game-based' without naming a provider.",
    whatWeKnow: [
      "Some employers describe an interactive game or task-based assessment and do not name the provider (BDO, for example).",
      "Game-based assessments commonly combine memory, attention, reaction and risk tasks. Some measure traits, which have no right answers, and some measure ability.",
    ],
    caution: "Without a named provider we cannot say which tasks you will meet, so these are the most commonly described task types.",
    match: /^$/,
    gameIds: ["flashback", "stop", "digit-span", "balloon", "stroop", "group-exercise"],
    confidence: "inferred",
    sources: [TJ, GRAD],
    checked: "2026-11-20",
    faqs: [
      {
        q: "What if my employer just says 'games' or 'game-based'?",
        a: "Then you cannot know which tasks you will meet. Ask the employer, or read your invitation for the provider's name. If it names one of the providers on this site, use that page.",
      },
    ],
  },
];

export const getProvider = (id: string) => PROVIDERS.find((p) => p.id === id);

/** A stage or firm must actually mention games or a game provider before any provider is suggested. */
export const GAME_GATE = /\bgames?\b|gamif|game-based|arctic shores|pymetrics|harver|neurosight|switch ?challenge|cosmic cadet|task-based/i;

/**
 * The providers a stage's text points to. Empty unless it mentions a game-based assessment; the unnamed-provider entry
 * when it does but names no one. Order follows the list above.
 */
export function providersForText(text: string): Provider[] {
  if (!GAME_GATE.test(text)) return [];
  const named = PROVIDERS.filter((p) => p.id !== GENERAL_ID && p.match.test(text));
  return named.length ? named : [PROVIDERS.find((p) => p.id === GENERAL_ID)!];
}
