import { describe, expect, it } from "vitest";
import { CHAT_SKILLS, chatMax, chatScore } from "@/lib/games/chat";
import { MOCK_SCENARIOS, getScenario } from "@/lib/games/scenarios";
import { FIRMS } from "@/lib/firms";
import { classify, exerciseParts } from "@/lib/mockprocess/auto";
import { ASSESSOR_QUESTIONS, PRESENTATION_BRIEFS, WRITTEN_TASKS } from "@/lib/mockprocess/cases";
import { ALL_MOCKS, MOCKS, getMock } from "@/lib/mockprocess/definitions";
import { exerciseKind, mockAnchors } from "@/lib/mockprocess/anchors";

const stage = (name: string, format: string) => ({ order: 1, name, format, tips: [], confidence: "official" as const, provider: undefined, durationMins: undefined, source: "x" });

describe("what an assessment-centre stage contains", () => {
  it("reads the exercises from the employer's own stage text", () => {
    const p = exerciseParts(stage("Assessment centre", "A group exercise, a presentation, an in-tray task and an interview.") as never);
    expect(p).toMatchObject({ group: true, presentation: true, written: true, caseStudy: false, role: false });
    expect(exerciseParts(stage("Assessment day", "A case study and a role-play.") as never)).toMatchObject({ caseStudy: true, role: true, group: false });
    expect(exerciseParts(stage("Assessment centre", "Interviews and tours.") as never)).toMatchObject({ group: false, presentation: false, caseStudy: false, written: false, role: false });
  });
});

describe("every employer's mock matches what the employer says its exercises are", () => {
  it("builds a group, presentation, written or role-play stage wherever the employer's own stage names one", () => {
    let checked = 0;
    for (const f of FIRMS) {
      const m = ALL_MOCKS.find((x) => x.firm === f.slug);
      if (!m || MOCKS.some((x) => x.firm === f.slug)) continue;
      for (const s of f.stages.filter((x) => classify(x) === "exercise")) {
        const parts = exerciseParts(s);
        const mine = m.stages.filter((x) => x.stageOrder === s.order);
        const has = (pred: (st: (typeof mine)[number]) => boolean) => mine.some(pred);
        if (parts.group) expect(has((x) => x.kind === "group" && x.scenarioId.startsWith("group")), `${f.slug} group`).toBe(true);
        if (parts.role) expect(has((x) => x.kind === "group" && x.scenarioId.startsWith("role")), `${f.slug} role`).toBe(true);
        if (parts.presentation) {
          expect(has((x) => x.kind === "qa" && /presentation$/.test(x.name)), `${f.slug} presentation`).toBe(true);
          expect(has((x) => x.kind === "qa" && /questions from the assessors$/.test(x.name)), `${f.slug} questions`).toBe(true);
        }
        if (parts.written) expect(has((x) => x.kind === "qa" && /written exercise$/.test(x.name)), `${f.slug} written`).toBe(true);
        expect(has((x) => x.kind === "qa" && x.mode === "interview"), `${f.slug} interview`).toBe(true);
        checked++;
      }
    }
    expect(checked).toBeGreaterThanOrEqual(20);
  });
  it("gives a mock to every researched employer that publishes enough to simulate, and says which do not", () => {
    const without = FIRMS.filter((f) => !getMock(f.slug)).map((f) => f.slug);
    expect(without).toEqual(["cibc", "civil-service-fast-track"]);
    expect(getMock("fca")).toBeTruthy();
  });
  it("no longer leaves group exercises as read-only notes in the hand-built mocks", () => {
    for (const m of MOCKS)
      for (const s of m.stages) if (s.kind === "info") expect(`${s.name} ${s.note ?? ""}`).not.toMatch(/group (task|exercise|activity)s? cannot be simulated/i);
    for (const slug of ["barclays", "lloyds", "jp-morgan", "morgan-stanley", "amazon"]) expect(getMock(slug)!.stages.some((s) => s.kind === "group"), slug).toBe(true);
  });
  it("only points group stages at scenarios that exist", () => {
    for (const m of ALL_MOCKS) for (const s of m.stages) if (s.kind === "group") expect(getScenario(s.scenarioId), `${m.firm}: ${s.name}`).toBeTruthy();
  });
});

describe("the scripted scenarios", () => {
  it("have five moments of three choices, each choice with a note, all four behaviours available, and a higher mark for the best choices", () => {
    for (const sc of MOCK_SCENARIOS) {
      expect(sc.turns, sc.id).toHaveLength(5);
      for (const t of sc.turns) {
        expect(t.options).toHaveLength(3);
        for (const o of t.options) {
          expect(o.note.length).toBeGreaterThan(20);
          expect(o.reply.text.length).toBeGreaterThan(0);
        }
      }
      const max = chatMax(sc);
      for (const k of CHAT_SKILLS) expect(max[k], `${sc.id} ${k}`).toBeGreaterThan(0);
      const best = sc.turns.map((t) => t.options.reduce((bi, o, i) => (Object.values(o.scores).reduce((a, b) => a + (b ?? 0), 0) > Object.values(t.options[bi].scores).reduce((a, b) => a + (b ?? 0), 0) ? i : bi), 0));
      const worst = sc.turns.map((t) => t.options.reduce((bi, o, i) => (Object.values(o.scores).reduce((a, b) => a + (b ?? 0), 0) < Object.values(t.options[bi].scores).reduce((a, b) => a + (b ?? 0), 0) ? i : bi), 0));
      const sum = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
      expect(sum(chatScore(sc, best))).toBeGreaterThan(sum(chatScore(sc, worst)));
    }
  });
});

describe("presentation practice material", () => {
  it("has several different briefs, assessor questions and written tasks", () => {
    for (const bank of [PRESENTATION_BRIEFS, ASSESSOR_QUESTIONS, WRITTEN_TASKS]) {
      expect(bank.length).toBeGreaterThanOrEqual(3);
      expect(new Set(bank).size).toBe(bank.length);
      for (const t of bank) expect(t.length).toBeGreaterThan(40);
    }
  });
  it("marks a presentation on its message, structure, time and questions, and the assessors' questions on their own criteria", () => {
    expect(exerciseKind("Assessment centre: presentation")).toBe("presentation");
    expect(exerciseKind("Assessment centre: questions from the assessors")).toBe("qanda");
    const ids = (n: string) => mockAnchors({ mode: "exercise", stageName: n, framework: { items: ["Integrity"] } }).map((a) => a.id);
    expect(ids("Assessment centre: presentation")).toEqual(["ex-clear", "ex-structure", "ex-time", "ex-questions", "fw-0"]);
    expect(ids("Assessment centre: questions from the assessors")).toEqual(["ex-direct", "ex-justify", "ex-honest", "fw-0"]);
    expect(ids("Assessment centre: written exercise")).toContain("ex-written");
  });
});
