import { describe, expect, it } from "vitest";
import { CHAT_SCENARIOS, CHAT_SKILLS, chatMax, chatScore, orderedOptions } from "@/lib/games/chat";
import { DISCO, discoRound, discoSequenceCorrect } from "@/lib/games/cognitive";
import { TRAITS, portraitItems, portraitScore } from "@/lib/games/portrait";

describe("chat scenarios", () => {
  it("have five turns of three options, with every behaviour available somewhere and nothing out of range", () => {
    for (const s of CHAT_SCENARIOS) {
      expect(s.turns).toHaveLength(5);
      for (const t of s.turns) {
        expect(t.messages.length).toBeGreaterThan(0);
        expect(t.options).toHaveLength(3);
        for (const o of t.options) {
          expect(o.text.length).toBeGreaterThan(10);
          expect(o.note.length).toBeGreaterThan(20);
          expect(o.reply.text.length).toBeGreaterThan(0);
          for (const v of Object.values(o.scores)) expect(Math.abs(v)).toBeLessThanOrEqual(2);
        }
        expect(Math.max(...t.options.map((o) => Object.values(o.scores).reduce((a, b) => a + (b ?? 0), 0)))).toBeGreaterThan(Math.min(...t.options.map((o) => Object.values(o.scores).reduce((a, b) => a + (b ?? 0), 0))));
      }
      const max = chatMax(s);
      for (const k of CHAT_SKILLS) expect(max[k]).toBeGreaterThan(0);
    }
  });
  it("scores the best option on every turn at the maximum and never below zero", () => {
    for (const s of CHAT_SCENARIOS) {
      const best = s.turns.map((t) => t.options.reduce((bi, o, i) => (Object.values(o.scores).reduce((a, b) => a + (b ?? 0), 0) > Object.values(t.options[bi].scores).reduce((a, b) => a + (b ?? 0), 0) ? i : bi), 0));
      const got = chatScore(s, best);
      const max = chatMax(s);
      for (const k of CHAT_SKILLS) {
        expect(got[k]).toBeGreaterThan(0);
        expect(got[k]).toBeLessThanOrEqual(max[k]);
      }
      const worst = chatScore(s, s.turns.map(() => 99));
      for (const k of CHAT_SKILLS) expect(worst[k]).toBe(0);
    }
  });
  it("shuffles options the same way for the same seed and keeps all three", () => {
    const t = CHAT_SCENARIOS[0].turns[0];
    expect(orderedOptions(t, 4, 0)).toEqual(orderedOptions(t, 4, 0));
    expect(new Set(orderedOptions(t, 4, 0).map((o) => o.text))).toEqual(new Set(t.options.map((o) => o.text)));
  });
});

describe("portrait", () => {
  it("makes 20 pairs of different traits, each trait eight times, deterministically", () => {
    const items = portraitItems(3);
    expect(items).toHaveLength(20);
    expect(portraitItems(3)).toEqual(items);
    const seen = Object.fromEntries(TRAITS.map((t) => [t, 0]));
    for (const it of items) {
      expect(it.a.trait).not.toBe(it.b.trait);
      seen[it.a.trait]++;
      seen[it.b.trait]++;
    }
    for (const t of TRAITS) expect(seen[t]).toBe(8);
  });
  it("scores as shares that add up across traits (a forced choice always picks one)", () => {
    const items = portraitItems(1);
    const s = portraitScore(items, items.map(() => "a"));
    expect(Object.values(s).reduce((a, b) => a + b * 8, 0)).toBeCloseTo(20);
    for (const v of Object.values(s)) expect(v).toBeLessThanOrEqual(1);
  });
});

describe("disconumbers", () => {
  it("lights 2 to 7 different circles, adds their numbers, and offers the right sum among four", () => {
    for (let level = 0; level < 9; level++) {
      const r = discoRound(5, level);
      expect(r.sequence.length).toBe(Math.min(7, 2 + level));
      expect(new Set(r.sequence).size).toBe(r.sequence.length);
      expect(r.sequence.every((c) => c >= 0 && c < DISCO.circles)).toBe(true);
      expect(r.sum).toBe(r.sequence.reduce((s, c) => s + r.numbers[c], 0));
      expect(new Set(r.options).size).toBe(4);
      expect(r.options).toContain(r.sum);
      expect(discoSequenceCorrect(r, r.sequence)).toBe(true);
      expect(discoSequenceCorrect(r, [...r.sequence].reverse())).toBe(r.sequence.length === 1);
    }
  });
});
