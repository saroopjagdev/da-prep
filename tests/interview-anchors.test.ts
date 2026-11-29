import { describe, expect, it } from "vitest";
import { STAGES } from "@/lib/interview";
import { anchorsFor, applyIndicators, bandFor, evidenceInAnswer, indicatorShare, resolveIndicators, rubricNote } from "@/lib/interview-anchors";

describe("what an answer is marked against", () => {
  it("gives every stage and question position a non-empty, duplicate-free list with a source link on each", () => {
    for (const stage of STAGES)
      for (let i = 0; i < 6; i++) {
        const a = anchorsFor(stage, i);
        expect(a.length).toBeGreaterThanOrEqual(2);
        expect(new Set(a.map((x) => x.id)).size).toBe(a.length);
        for (const x of a) {
          expect(x.url).toMatch(/^https:\/\//);
          expect(x.text.length).toBeGreaterThan(15);
          if (x.source === "official") expect(x.quote && x.quote.length).toBeGreaterThan(15);
        }
      }
  });
  it("uses published Civil Service behaviours for competency and ethics, with the published words kept", () => {
    for (const stage of ["competency", "ethics"] as const)
      for (let i = 0; i < 5; i++) expect(anchorsFor(stage, i).filter((x) => x.source === "official").length).toBeGreaterThanOrEqual(3);
    expect(anchorsFor("competency", 0).map((x) => x.quote)).toContain("proactively contribute to the work of the whole team and remain open to taking on new and different roles");
    expect(anchorsFor("competency", 4).map((x) => x.quote)).toContain("always work with focus and pace to get the job done on time and to a high standard");
  });
  it("marks motivation, strengths, commercial and technical only on reported guidance, and says there is no published rubric", () => {
    for (const stage of ["motivation", "strengths", "commercial", "technical"] as const) {
      expect(anchorsFor(stage, 0).every((x) => x.source === "reported")).toBe(true);
      expect(rubricNote(stage)).toMatch(/no published rubric/i);
    }
    expect(rubricNote("competency")).toMatch(/Civil Service/);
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
});

describe("marks come from the evidence", () => {
  const answer = "In Year 11 our robotics club was behind. I split the work by strengths and we finished two days early.";
  it("gives one point for shown and a half for partly, and bands the share", () => {
    const anchors = anchorsFor("motivation", 0);
    const r = resolveIndicators(anchors, [{ id: "specific", status: "shown", evidence: "I split the work by strengths" }, { id: "own-story", status: "partly", evidence: "our robotics club was behind" }], answer);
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
