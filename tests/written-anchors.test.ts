import { describe, expect, it } from "vitest";
import { applyMockIndicators, exerciseKind, mockAnchors } from "@/lib/mockprocess/anchors";
import { anchorsForWritten, autoFor, markWritten } from "@/lib/review-anchors";

const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(" ");

describe("written work is marked against published guidance", () => {
  it("marks a personal statement on UCAS's three questions and what UCAS says to avoid", () => {
    const q = anchorsForWritten("statement").map((a) => a.quote);
    expect(q).toContain("Why do you want to study this course or subject?");
    expect(q).toContain("How have your qualifications and studies helped you to prepare for this course or subject?");
    expect(q).toContain("What else have you done to prepare outside of education, and why are these experiences useful?");
    expect(q).toContain("avoid repeating yourself across the three questions");
  });
  it("marks a cover letter on UCAS's cover letter guidance, including about one side of A4", () => {
    const ids = anchorsForWritten("cover").map((a) => a.id);
    for (const id of ["cl-role", "cl-skills", "cl-not-cv", "cl-why-org", "cl-numbers", "cl-close", "cl-length"]) expect(ids).toContain(id);
  });
  it("marks an application answer on STAR, own part and result, adding the question and word limit only when there are some", () => {
    expect(anchorsForWritten("answer").map((a) => a.id)).toEqual(["star", "own-part", "result", "specific"]);
    expect(anchorsForWritten("answer", { hasQuestion: true, wordLimit: 200 }).map((a) => a.id)).toEqual(["star", "own-part", "result", "specific", "ans-question", "ans-limit"]);
  });
  it("marks a CV on UCAS's CV guidance, checking tailoring only when there is something to tailor to, and never on employer values", () => {
    const plain = anchorsForWritten("cv").map((a) => a.id);
    expect(plain).not.toContain("cv-tailored");
    expect(anchorsForWritten("cv", { hasTailoring: true }).map((a) => a.id)).toContain("cv-tailored");
    expect(anchorsForWritten("cv", { values: ["Integrity"], hasTailoring: true }).some((a) => a.id === "emp-values")).toBe(false);
    expect(anchorsForWritten("statement", { values: ["Integrity", "Teamwork"] }).find((a) => a.id === "emp-values")?.text).toContain("Integrity, Teamwork");
  });
  it("gives every indicator a plain sentence and, for official ones, the published words", () => {
    for (const kind of ["statement", "answer", "cover", "cv"] as const)
      for (const a of anchorsForWritten(kind, { hasQuestion: true, wordLimit: 100, hasTailoring: true, values: ["A"] })) {
        expect(a.text.length).toBeGreaterThan(15);
        if (a.source === "official" && a.id !== "emp-values") expect(a.quote && a.quote.length).toBeGreaterThan(10);
      }
  });
});

describe("code decides the objective checks", () => {
  it("decides CV length from the word count, and spots unnecessary personal details", () => {
    expect(autoFor("cv", words(500))["cv-length"].status).toBe("shown");
    expect(autoFor("cv", words(900))["cv-length"].status).toBe("partly");
    expect(autoFor("cv", words(1200))["cv-length"].status).toBe("not");
    expect(autoFor("cv", "Education\nA levels\nMarital status: single")["cv-personal"].status).toBe("not");
    expect(autoFor("cv", "Education\nA levels in maths")["cv-personal"].status).toBe("shown");
  });
  it("decides cover letter length (about one side of A4) and a word limit", () => {
    expect(autoFor("cover", words(320))["cl-length"].status).toBe("shown");
    expect(autoFor("cover", words(200))["cl-length"].status).toBe("partly");
    expect(autoFor("cover", words(80))["cl-length"].status).toBe("not");
    expect(autoFor("answer", words(90), { wordLimit: 100 })["ans-limit"]).toEqual({ status: "shown", evidence: "90 of 100 words" });
    expect(autoFor("answer", words(120), { wordLimit: 100 })["ans-limit"].status).toBe("not");
  });
});

describe("a written score is worked out from the evidence", () => {
  const text = "I want this role because I built a weather station in Year 10 and learned to code. " + words(300);
  it("counts only quotations that are really in the text, and lets code settle length and personal details", () => {
    const raw = [
      { id: "cl-role", status: "shown" as const, evidence: "I want this role because I built a weather station" },
      { id: "cl-skills", status: "shown" as const, evidence: "I won an international award" },
    ];
    const r = markWritten("cover", text, raw);
    expect(r.indicators.find((i) => i.id === "cl-role")?.status).toBe("shown");
    expect(r.indicators.find((i) => i.id === "cl-skills")).toMatchObject({ status: "not", verified: false });
    expect(r.indicators.find((i) => i.id === "cl-length")?.status).toBe("shown");
    expect(r.score).toBe(Math.round((2 / 7) * 100));
    expect(markWritten("cover", text, raw)).toEqual(r);
  });
  it("scores an empty text at zero whatever the model says", () => {
    const raw = anchorsForWritten("cv").map((a) => ({ id: a.id, status: "shown" as const, evidence: "anything at all" }));
    expect(markWritten("cv", "", raw).score).toBe(0);
  });
  it("accepts a judgement about an absence (no slips) without a quotation", () => {
    const r = markWritten("cv", "Education: A levels in maths and physics. " + words(100), [{ id: "cv-polish", status: "shown" }]);
    expect(r.indicators.find((i) => i.id === "cv-polish")).toMatchObject({ status: "shown", verified: true });
  });
});

describe("mock process stages", () => {
  const fw = { items: ["Integrity", "Teamwork", "Curiosity"] };
  it("recognises the kind of exercise from the stage name", () => {
    expect(exerciseKind("Virtual assessment centre: case study")).toBe("case");
    expect(exerciseKind("Experience Day: case study and presentation")).toBe("presentation");
    expect(exerciseKind("Group exercise")).toBe("group");
    expect(exerciseKind("Job simulation: inbox tasks")).toBe("inbox");
    expect(exerciseKind("Final interview")).toBe("general");
  });
  it("marks interview and video stages on structure and the employer's own framework, and exercises on the criteria for their type", () => {
    const iv = mockAnchors({ mode: "interview", stageName: "Final interview", framework: fw }).map((a) => a.id);
    expect(iv).toEqual(["star", "own-part", "result", "specific", "fw-0", "fw-1"]);
    expect(mockAnchors({ mode: "video", stageName: "Video interview", framework: fw }).some((a) => a.id === "fw-0")).toBe(true);
    expect(mockAnchors({ mode: "exercise", stageName: "Group exercise", framework: fw }).map((a) => a.id)).toEqual(["ex-team", "ex-notdominate", "ex-listen", "ex-priorities", "fw-0"]);
    expect(mockAnchors({ mode: "exercise", stageName: "Presentation", framework: fw }).map((a) => a.id)).toContain("ex-time");
  });
  it("replaces the model's numbers with ones worked out from the quoted evidence", () => {
    const ctx = { mode: "interview" as const, stageName: "Final interview", framework: fw };
    const answers = ["I split the work by strengths and we finished early.", ""];
    const out = { overall: 88, turns: [{ score: 9 }, { score: 9 }] };
    const raw = [[{ id: "own-part", status: "shown" as const, evidence: "I split the work by strengths" }, { id: "star", status: "shown" as const, evidence: "a quote that is not there" }], undefined];
    const r = applyMockIndicators(out, ctx, answers, raw);
    expect(r.turns[1].score).toBe(0);
    expect(r.turns[0].score).toBe(Math.round((1 / 6) * 10));
    expect(r.overall).toBe(Math.round(((r.turns[0].score + r.turns[1].score) / 2) * 10));
    expect(r.overall).not.toBe(88);
  });
});
