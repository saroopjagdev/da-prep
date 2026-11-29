// Canned AI responses for local development and UI testing. Only used when MOCK_AI=1 outside production.

import type { Stage, Turn } from "@/lib/interview";
import { anchorsFor } from "@/lib/interview-anchors";
import { anchorsForWritten, type WrittenContext, type WrittenKind } from "@/lib/review-anchors";

export const mockScore = (turns: Turn[], stage: Stage = "competency", ctx: { values?: string[] } = {}) => ({
  overall: 64,
  summary: "A solid start. Your motivation comes through, but your examples need more specific detail and measurable results.",
  strengths: ["Clear, positive tone", "Relevant examples chosen", "Good link to the role"],
  improvements: ["Add numbers or outcomes to your results", "Say what you personally did, not just the team", "Keep answers to about a minute"],
  nextSteps: [
    "Add one number or result to every example.",
    "Learn two facts about the employer's business and use one in your 'why us' answer.",
    "Follow one business news story this week and practise explaining why it matters.",
  ],
  turns: turns.map((t, i) => ({
    score: 5 + (i % 4),
    feedback:
      t.answer === "(no answer given)"
        ? "No answer was given. In a real recorded interview this would score zero, so always say something."
        : "Good start and easy to follow. Make the result more concrete: what changed because of what you did?",
    star: { situation: true, task: i % 2 === 0, action: true, result: i % 3 === 0 },
    indicators: anchorsFor(stage, i, ctx).map((a, k) => ({ id: a.id, status: k === 0 ? ("shown" as const) : k === 1 ? ("partly" as const) : ("not" as const), evidence: k < 2 ? t.answer.split(" ").slice(0, 4).join(" ") : "" })),
    betterAnswer:
      "In my Year 12 project I led a team of four. We were behind schedule, so I split the work by strengths [add detail: how?]. We finished two days early and got top marks [add detail: what mark?].",
  })),
});

export const mockStar = () => ({
  situation: "In Year 11 our robotics club was three weeks behind on a competition build.",
  task: "As team lead I was responsible for getting the robot ready and keeping everyone on track.",
  action: "I split the work by each member's strengths, set short daily goals and checked progress every lunchtime.",
  result: "We finished two days early and placed second out of 14 teams [add detail: how was this judged?].",
  tip: "Add one number showing the impact, such as time saved or your final ranking.",
});

/** Canned indicator judgements for local development: the first two shown with a quotation from the text, the rest not. */
const mockIndicators = (kind: WrittenKind, text: string, ctx: WrittenContext) =>
  anchorsForWritten(kind, ctx).map((a, k) => ({ id: a.id, status: k === 0 ? ("shown" as const) : k === 1 ? ("partly" as const) : ("not" as const), evidence: k < 2 ? text.split(" ").slice(0, 4).join(" ") : "" }));

export const mockReview = (kind: "statement" | "answer" | "cover" = "statement", text = "", ctx: WrittenContext = {}) => ({
  score: 60,
  summary: "Enthusiastic and readable, but it reads generally. Tie your experience to this specific role and employer.",
  strengths: ["Genuine motivation", "Clear structure"],
  improvements: ["Name the employer and role", "Replace claims like 'hard-working' with an example", "Finish with what you will contribute"],
  rewrittenOpening:
    "I want to combine real engineering work with a degree, which is why the Mechanical Engineering Degree Apprenticeship at your company is my first choice [add detail: why this employer?].",
  indicators: mockIndicators(kind, text, ctx),
});

