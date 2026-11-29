import { describe, expect, it } from "vitest";
import { BASIC_LABELS, E_MOTIONS, FACES, FACE_LABELS, FACE_SETTINGS, FACE_STORIES, emotionTrials, faceScore, faceTrials } from "@/lib/games/faces";

describe("face settings", () => {
  it("has ten labels, each with its own look and its own story, and no two looks the same", () => {
    expect(FACE_LABELS).toHaveLength(10);
    expect(new Set(FACE_LABELS.map((l) => JSON.stringify(FACE_SETTINGS[l]))).size).toBe(10);
    expect(new Set(FACE_LABELS.map((l) => FACE_STORIES[l])).size).toBe(10);
    for (const l of FACE_LABELS) {
      const s = FACE_SETTINGS[l];
      expect(Math.abs(s.curve)).toBeLessThanOrEqual(1);
      expect(s.eye).toBeGreaterThan(0.2);
      expect(s.open).toBeGreaterThanOrEqual(0);
      expect(FACE_STORIES[l].length).toBeGreaterThan(30);
    }
  });
  it("keeps the six basic emotions inside the ten", () => {
    for (const l of BASIC_LABELS) expect(FACE_LABELS).toContain(l);
    expect(BASIC_LABELS).toHaveLength(6);
  });
});

describe("face trials", () => {
  it("makes 14 trials, half with a story, with the right time for each, every label at least once, and the same for the same seed", () => {
    const t = faceTrials(3);
    expect(t).toHaveLength(FACES.trials);
    expect(faceTrials(3)).toEqual(t);
    expect(new Set(t.map((x) => x.label)).size).toBe(10);
    expect(t.filter((x) => x.story)).toHaveLength(7);
    for (const x of t) {
      expect(x.seconds).toBe(x.story ? FACES.storySeconds : FACES.photoSeconds);
      if (x.story) expect(x.story).toBe(FACE_STORIES[x.label]);
    }
  });
  it("makes 20 emotion trials from the six basic emotions, never the same twice running", () => {
    const t = emotionTrials(5);
    expect(t).toHaveLength(E_MOTIONS.trials);
    for (const [i, x] of t.entries()) {
      expect(BASIC_LABELS).toContain(x.label);
      expect(x.story).toBeNull();
      if (i) expect(x.label).not.toBe(t[i - 1].label);
    }
    expect(new Set(t.map((x) => x.label)).size).toBe(6);
  });
  it("scores overall, with a story and without, and counts unanswered", () => {
    const t = faceTrials(1);
    const answers = t.map((x, i) => (i % 3 === 0 ? null : x.label));
    const s = faceScore(t, answers);
    expect(s.total).toBe(14);
    expect(s.unanswered).toBe(answers.filter((a) => a === null).length);
    expect(s.correct).toBe(14 - s.unanswered);
    expect(s.storyCorrect + s.aloneCorrect).toBe(s.correct);
    expect(s.storyTotal + s.aloneTotal).toBe(14);
  });
});
