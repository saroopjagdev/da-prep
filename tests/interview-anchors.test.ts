import { describe, expect, it } from "vitest";
import { STAGES } from "@/lib/interview";
import { anchorsFor, applyIndicators, bandFor, evidenceInAnswer, indicatorShare, resolveIndicators } from "@/lib/interview-anchors";

describe("what an answer is marked against", () => {
  it("gives every stage and question position three to six distinct indicators, each with a source and a plain sentence", () => {
    for (const stage of STAGES)
      for (let i = 0; i < 6; i++) {
        const a = anchorsFor(stage, i);
        expect(a.length).toBeGreaterThanOrEqual(3);
        expect(a.length).toBeLessThanOrEqual(6);
        expect(new Set(a.map((x) => x.id)).size).toBe(a.length);
        for (const x of a) {
          expect(x.url).toMatch(/^https:\/\//);
          expect(x.text.length).toBeGreaterThan(15);
          if (x.source === "official") expect(x.quote && x.quote.length).toBeGreaterThan(15);
        }
      }
  });
  it("uses published behaviours for competency and ethics, with the published words kept", () => {
    for (const stage of ["competency", "ethics"] as const)
      for (let i = 0; i < 5; i++) expect(anchorsFor(stage, i).filter((x) => x.source === "official").length).toBeGreaterThanOrEqual(3);
    expect(anchorsFor("competency", 0).map((x) => x.quote)).toContain("proactively contribute to the work of the whole team and remain open to taking on new and different roles");
    expect(anchorsFor("competency", 4).map((x) => x.quote)).toContain("always work with focus and pace to get the job done on time and to a high standard");
  });
  it("uses the strengths framework for strengths questions: what you do well, enjoy and do often", () => {
    const q = anchorsFor("strengths", 0).map((x) => x.quote);
    expect(q).toContain("you can perform an activity/behaviour to a high level of capability");
    expect(q).toContain("you feel motivated, enthused and empowered when doing the activity");
    expect(q).toContain("you do the activity regularly and as often as possible");
  });
  it("marks commercial answers on the wider environment, research and an opinion with evidence, and technical answers on how you think", () => {
    const ids = (s: "commercial" | "technical") => new Set([0, 1, 2, 3, 4].flatMap((i) => anchorsFor(s, i).map((x) => x.id)));
    for (const id of ["ca-environment", "ca-research", "ca-opinion", "ca-customers", "ca-competitors"]) expect(ids("commercial")).toContain(id);
    for (const id of ["tech-aloud", "tech-clarify", "tech-plain", "tech-tradeoff"]) expect(ids("technical")).toContain(id);
  });
  it("adds the employer's own published values when an employer is chosen, for the stages where values are assessed", () => {
    const values = ["Integrity", "Teamwork", "Curiosity"];
    for (const stage of ["competency", "motivation", "strengths", "ethics"] as const) {
      const a = anchorsFor(stage, 0, { values });
      const v = a.find((x) => x.id === "emp-values");
      expect(v?.text).toContain("Integrity, Teamwork, Curiosity");
      expect(v?.source).toBe("official");
      expect(anchorsFor(stage, 0).some((x) => x.id === "emp-values")).toBe(false);
    }
    expect(anchorsFor("technical", 0, { values }).some((x) => x.id === "emp-values")).toBe(false);
  });
});

describe("evidence has to be the candidate's own words", () => {
  const answer = "In Year 11 our robotics club was behind. I split the work by strengths and we finished two days early.";
  it("accepts a quotation from the answer, ignoring case and punctuation, and rejects words that are not there", () => {
    expect(evidenceInAnswer(answer, "I split the work by strengths")).toBe(true);
    expect(evidenceInAnswer(answer, "i split the work, by STRENGTHS!")).toBe(true);
    expect(evidenceInAnswer(answer, "I led a team of ten to a national final")).toBe(false);
    expect(evidenceInAnswer(answer, "yes")).toBe(false);
    expect(evidenceInAnswer(answer, "")).toBe(false);
  });
  it("counts a behaviour as not shown when its quotation is not in the answer, and says it could not be verified", () => {
    const anchors = anchorsFor("competency", 0);
    const r = resolveIndicators(anchors, [{ id: "star", status: "shown", evidence: "I won the national final" }, { id: "own-part", status: "shown", evidence: "I split the work by strengths" }], answer);
    expect(r.find((x) => x.id === "star")).toMatchObject({ status: "not", verified: false, evidence: "" });
    expect(r.find((x) => x.id === "own-part")).toMatchObject({ status: "shown", verified: true });
    expect(r.find((x) => x.id === "result")).toMatchObject({ status: "not", verified: true });
  });
  it("marks nothing as shown for an empty answer or a missing report, whatever the model says", () => {
    const anchors = anchorsFor("competency", 1);
    for (const ans of ["", "(no answer given)"]) {
      const r = resolveIndicators(anchors, anchors.map((a) => ({ id: a.id, status: "shown" as const, evidence: "anything at all here" })), ans);
      expect(r.every((x) => x.status === "not")).toBe(true);
    }
    expect(resolveIndicators(anchors, undefined, answer).every((x) => x.status === "not")).toBe(true);
  });
  it("lets code decide an indicator by itself (such as a word count) without a quotation", () => {
    const anchors = anchorsFor("competency", 0);
    const r = resolveIndicators(anchors, undefined, answer, { result: { status: "shown", evidence: "42 words" } });
    expect(r.find((x) => x.id === "result")).toMatchObject({ status: "shown", evidence: "42 words", verified: true });
    expect(resolveIndicators(anchors, undefined, "", { result: { status: "shown", evidence: "0 words" } }).every((x) => x.status === "not")).toBe(true);
  });
});

describe("marks come from the evidence", () => {
  const answer = "In Year 11 our robotics club was behind. I split the work by strengths and we finished two days early.";
  it("gives one point for shown and a half for partly, and bands the share", () => {
    const anchors = anchorsFor("technical", 1);
    const r = resolveIndicators(anchors, [{ id: "specific", status: "shown", evidence: "I split the work by strengths" }, { id: "own-part", status: "partly", evidence: "our robotics club was behind" }], answer);
    expect(indicatorShare(r)).toBeCloseTo(1.5 / 3);
    expect(bandFor(1)).toBe("Strong");
    expect(bandFor(0.6)).toBe("Developing");
    expect(bandFor(0.2)).toBe("Not yet");
  });
  it("replaces the model's own scores with ones worked out from the verified indicators, the same every time", () => {
    const turns = [{ answer }, { answer: "(no answer given)" }];
    const out = { overall: 91, turns: [{ score: 9, x: 1 }, { score: 9, x: 2 }] };
    const raw = [anchorsFor("competency", 0).map((a) => ({ id: a.id, status: "shown" as const, evidence: "I split the work by strengths" })), undefined];
    const a = applyIndicators(out, turns, "competency", raw);
    const b = applyIndicators(out, turns, "competency", raw);
    expect(a).toEqual(b);
    expect(a.turns[1].score).toBe(0);
    expect(a.turns[0].score).toBeGreaterThan(0);
    expect(a.turns[0].score).toBeLessThanOrEqual(10);
    expect(a.overall).toBe(Math.round(((a.turns[0].score + a.turns[1].score) / 2) * 10));
    expect(a.overall).not.toBe(91);
    expect(a.turns[0].x).toBe(1);
  });
});
