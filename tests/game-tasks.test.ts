import { describe, expect, it } from "vitest";
import {
  BALLOONS,
  BALLOON_COLOURS,
  EEFRT,
  LOCK,
  lockAngle,
  likelierSide,
  PREDICT,
  PREDICT_DAY_CHANCE,
  predictSummary,
  predictTrials,
  lockError,
  lockHit,
  lockTrend,
  TOWER_DISCS,
  TOWER_DISTANCES,
  arrowSets,
  balloonSet,
  effortTrials,
  hasCorners,
  lengthTrials,
  lockSpec,
  segmentAt,
  stacksKey,
  summariseBalloons,
  summariseLengths,
  ticketTrials,
  towerDistances,
  towerMove,
  towerPuzzles,
} from "@/lib/games/tasks";

describe("balloon (three colours)", () => {
  it("has 39 balloons, 13 of each colour, bursting within that colour's range, and is the same for the same seed", () => {
    const set = balloonSet(5);
    expect(set).toHaveLength(BALLOONS.rounds);
    expect(balloonSet(5)).toEqual(set);
    expect(balloonSet(6)).not.toEqual(set);
    for (const c of BALLOON_COLOURS) {
      const mine = set.filter((b) => b.colour === c.id);
      expect(mine).toHaveLength(13);
      for (const b of mine) {
        expect(b.burstAt).toBeGreaterThanOrEqual(1);
        expect(b.burstAt).toBeLessThanOrEqual(c.max);
      }
    }
  });
  it("banks only balloons that did not burst, and averages per colour", () => {
    const s = summariseBalloons([
      { colour: "blue", pumps: 4, popped: false },
      { colour: "blue", pumps: 9, popped: true },
      { colour: "green", pumps: 6, popped: false },
    ]);
    expect(s.bankedPence).toBe(50);
    expect(s.pops).toBe(1);
    expect(s.avgPumpsKept).toBe(5);
    expect(s.byColour.find((c) => c.colour === "blue")).toMatchObject({ avgPumps: 4, pops: 1, n: 2 });
  });
});

describe("tower of london", () => {
  it("moves only the top disc and never off an empty peg", () => {
    const s = [[0, 1], [2], []];
    expect(towerMove(s, 0, 2)).toEqual([[0], [2], [1]]);
    expect(towerMove(s, 2, 0)).toBe(s);
    expect(towerMove(s, 1, 1)).toBe(s);
  });
  it("finds the fewest moves by breadth-first search, the same in both directions", () => {
    const a = [[0, 1, 2, 3, 4], [], []];
    const b = [[], [], [4, 3, 2, 1, 0]];
    const d = towerDistances(a).get(stacksKey(b))!.d;
    expect(towerDistances(b).get(stacksKey(a))!.d).toBe(d);
    expect(towerDistances(a).get(stacksKey(a))!.d).toBe(0);
  });
  it("makes eight puzzles of rising difficulty whose start is exactly the stated number of moves from the target", () => {
    const puzzles = towerPuzzles(11);
    expect(puzzles.map((p) => p.best)).toEqual([...TOWER_DISTANCES]);
    for (const p of puzzles) {
      expect(p.start.flat().sort()).toEqual(Array.from({ length: TOWER_DISCS }, (_, i) => i));
      expect(towerDistances(p.target).get(stacksKey(p.start))!.d).toBe(p.best);
    }
    expect(towerPuzzles(11)).toEqual(puzzles);
  });
});

describe("arrows", () => {
  it("answers the middle arrow for blue or black sets and the side arrows for red ones", () => {
    for (const s of arrowSets(2, 300, true)) {
      expect(s.rule).toBe(s.colour === "red" ? "sides" : "middle");
      expect(s.answer).toBe(s.rule === "middle" ? s.middle : s.sides);
      expect(s.congruent).toBe(s.middle === s.sides);
    }
  });
  it("always answers the middle arrow when there is no colour rule, with about half conflicting", () => {
    const sets = arrowSets(4, 400, false);
    expect(sets.every((s) => s.rule === "middle" && s.answer === s.middle)).toBe(true);
    const conflicting = sets.filter((s) => !s.congruent).length;
    expect(conflicting).toBeGreaterThan(140);
    expect(conflicting).toBeLessThan(260);
  });
});

describe("tickets", () => {
  it("asks about the number at the top and the shape at the bottom, and marks where the rule switched", () => {
    const t = ticketTrials(3, 200);
    for (const [i, x] of t.entries()) {
      if (x.where === "top") expect(x.answer).toBe(x.number < 5 ? "L" : "R");
      else expect(x.answer).toBe(hasCorners(x.shape) ? "R" : "L");
      expect(x.switched).toBe(i > 0 && t[i - 1].where !== x.where);
    }
    expect(t.some((x) => x.switched)).toBe(true);
    expect(t.some((x) => !x.switched)).toBe(true);
  });
});

describe("lock", () => {
  it("finds the segment under the pointer on dials of different sizes, wrapping round", () => {
    expect(segmentAt(0)).toBe(0);
    expect(segmentAt(35)).toBe(0);
    expect(segmentAt(36)).toBe(1);
    expect(segmentAt(359)).toBe(9);
    expect(segmentAt(360 + 40)).toBe(1);
    expect(segmentAt(-1)).toBe(9);
    expect(segmentAt(359, 20)).toBe(19);
    expect(segmentAt(18, 20)).toBe(1);
  });
  it("has four stages of four locks, each with a narrower range, a faster base speed and a harder movement pattern", () => {
    expect(LOCK.stages).toBe(4);
    expect(LOCK.rounds).toBe(4);
    const motions: string[] = [];
    for (let stage = 0; stage < LOCK.stages; stage++) {
      motions.push(lockSpec(9, stage, 0).motion);
      for (let round = 0; round < LOCK.rounds; round++) {
        const s = lockSpec(9, stage, round);
        expect(s.segments).toBe(LOCK.segments[stage]);
        expect(s.target).toBeGreaterThanOrEqual(0);
        expect(s.target).toBeLessThan(s.segments);
        if (round > 0) {
          expect(s.speed).toBeGreaterThan(lockSpec(9, stage, round - 1).speed);
          expect(s.width).toBeLessThan(lockSpec(9, stage, round - 1).width);
        }
        if (stage > 0) expect(s.width).toBeLessThan(lockSpec(9, stage - 1, round).width);
      }
    }
    expect(motions).toEqual(["steady", "surge", "back-and-forth", "erratic"]);
    expect(lockSpec(1, 3, 3).width).toBeLessThan(12);
    expect(lockSpec(1, 0, 0).width).toBeGreaterThan(55);
  });
  it("moves steadily in stage one, speeds up and slows in stage two, and reverses in stages three and four", () => {
    const velocities = (stage: number) => {
      const s = lockSpec(4, stage, 1);
      const v: number[] = [];
      for (let t = 0; t < 6; t += 0.01) v.push((lockAngle(s, t + 0.01) - lockAngle(s, t)) / 0.01 / s.dir);
      return v;
    };
    const steady = velocities(0);
    expect(Math.max(...steady) - Math.min(...steady)).toBeLessThan(1e-6);
    const surge = velocities(1);
    expect(Math.min(...surge)).toBeGreaterThan(0);
    expect(Math.max(...surge) / Math.min(...surge)).toBeGreaterThan(5);
    for (const stage of [2, 3]) {
      const v = velocities(stage);
      expect(Math.min(...v)).toBeLessThan(0);
      expect(Math.max(...v)).toBeGreaterThan(0);
    }
  });
  it("is deterministic and can turn either way", () => {
    expect(lockAngle(lockSpec(5, 2, 1), 1.7)).toBe(lockAngle(lockSpec(5, 2, 1), 1.7));
    const dirs = new Set(Array.from({ length: 40 }, (_, i) => lockSpec(i, 0, 0).dir));
    expect(dirs.size).toBe(2);
  });
  it("opens the lock when the shaded range touches any part of the highlighted number", () => {
    // Number 0 on a ten-number dial spans 0 to 36 degrees; a 20-degree range centred on a covers a - 10 to a + 10.
    const s = { ...lockSpec(1, 0, 0), target: 0, segments: 10, width: 20 };
    expect(lockHit(18, s)).toBe(true);
    expect(lockHit(45, s)).toBe(true);
    expect(lockHit(-9, s)).toBe(true);
    expect(lockHit(47, s)).toBe(false);
    expect(lockHit(-11, s)).toBe(false);
    expect(lockHit(180, s)).toBe(false);
    expect(lockHit(60, { ...s, width: 60 })).toBe(true);
  });
  it("measures how far a press landed from the middle of the highlighted number", () => {
    expect(lockError(18, 0, 10)).toBeCloseTo(0);
    expect(lockError(0, 0, 10)).toBeCloseTo(18);
    expect(lockError(359, 0, 10)).toBeCloseTo(19);
    expect(lockError(180, 0, 10)).toBeCloseTo(162);
    expect(lockError(10, 9, 10)).toBeCloseTo(28);
  });
  it("compares the first third of presses with the last third, and says nothing for a short run", () => {
    expect(lockTrend([5, 5, 5])).toBeNull();
    expect(lockTrend([30, 28, 20, 14, 10, 6, 5, 5, 4])).toEqual({ first: (30 + 28 + 20) / 3, last: (5 + 5 + 4) / 3 });
  });
});

describe("night and day (predict)", () => {
  it("has eighty-eight rounds: eight practice, eighty scored, confidence asked on the last eight", () => {
    const t = predictTrials(3);
    expect(t).toHaveLength(PREDICT.practice + PREDICT.scored);
    expect(t.filter((x) => x.scored)).toHaveLength(80);
    expect(t.slice(0, 8).every((x) => !x.scored)).toBe(true);
    expect(t.filter((x) => x.confidence)).toHaveLength(8);
    expect(t.slice(-8).every((x) => x.confidence)).toBe(true);
  });
  it("shows each of eight pairs eleven times, every icon in two pairs, and is fixed for a seed", () => {
    const t = predictTrials(7);
    for (let p = 0; p < 8; p++) expect(t.filter((x) => x.pair === p)).toHaveLength(11);
    const icons = new Map<number, number>();
    for (let p = 0; p < 8; p++) for (const ic of t.find((x) => x.pair === p)!.icons) icons.set(ic, (icons.get(ic) ?? 0) + 1);
    expect([...icons.values()].every((n) => n === 2)).toBe(true);
    expect(predictTrials(7)).toEqual(t);
    expect(predictTrials(8)).not.toEqual(t);
  });
  it("makes each pair lean one way most of the time, not always", () => {
    let day = 0;
    let n = 0;
    for (let seed = 0; seed < 60; seed++)
      for (const x of predictTrials(seed).filter((y) => y.pair === 0)) {
        n++;
        if (x.outcome === "day") day++;
      }
    expect(day / n).toBeGreaterThan(0.72);
    expect(day / n).toBeLessThan(0.88);
    expect(likelierSide(0)).toBe("day");
    expect(likelierSide(3)).toBe("night");
    expect(Math.max(...PREDICT_DAY_CHANCE)).toBeCloseTo(0.8);
  });
  it("counts how often the likelier side was backed once the learning rounds are set aside", () => {
    const t = predictTrials(5);
    const always = t.map((x) => likelierSide(x.pair));
    const s = predictSummary(t, always, t.map(() => 8));
    expect(s.learned).toBe(1);
    expect(s.answered).toBe(80);
    expect(s.meanConfidence).toBe(8);
    const never = t.map((x) => (likelierSide(x.pair) === "day" ? "night" : "day") as "day" | "night");
    expect(predictSummary(t, never, []).learned).toBe(0);
    const skipped = predictSummary(t, t.map(() => null), []);
    expect(skipped.missed).toBe(80);
    expect(skipped.learned).toBe(0);
  });
  it("shows whether you stayed with the likelier side after a surprise", () => {
    const t = predictTrials(11);
    const steady = predictSummary(t, t.map((x) => likelierSide(x.pair)), []);
    expect(steady.afterSurprise).toBe(1);
    const flipper = predictSummary(t, t.map((x, i) => (i === 0 ? "day" : t.slice(0, i).reverse().find((y) => y.pair === x.pair)?.outcome ?? "day")), []);
    expect(flipper.afterSurprise ?? 0).toBeLessThan(1);
  });
});

describe("easy or hard (effort for reward)", () => {
  it("uses the published win chances and hard rewards, and each trial's draw is fixed", () => {
    const t = effortTrials(1, 24);
    expect(new Set(t.map((x) => `${x.probability}|${x.hardReward}`)).size).toBe(24);
    for (const x of t) {
      expect(EEFRT.probabilities).toContain(x.probability);
      expect(EEFRT.rewards).toContain(x.hardReward);
    }
    expect(effortTrials(1, 24)).toEqual(t);
    expect(EEFRT.easy.presses).toBe(30);
    expect(EEFRT.hard.presses).toBe(100);
  });
  it("wins more often at higher chances over many draws", () => {
    let low = 0, high = 0;
    for (let seed = 0; seed < 200; seed++)
      for (const x of effortTrials(seed, 24)) {
        if (x.probability === 0.12 && x.wins) low++;
        if (x.probability === 0.88 && x.wins) high++;
      }
    expect(high).toBeGreaterThan(low * 3);
  });
});

describe("lengths (reward learning)", () => {
  it("pays the rich side about three times in four and the other about one in four", () => {
    const t = lengthTrials(8, 4000, "long");
    const rate = (long: boolean) => t.filter((x) => x.long === long && x.rewarded).length / t.filter((x) => x.long === long).length;
    expect(rate(true)).toBeGreaterThan(0.7);
    expect(rate(true)).toBeLessThan(0.8);
    expect(rate(false)).toBeGreaterThan(0.2);
    expect(rate(false)).toBeLessThan(0.3);
  });
  it("scores accuracy and how much more often long was said than the faces required", () => {
    const t = [{ long: true, rewarded: true }, { long: false, rewarded: false }, { long: false, rewarded: true }, { long: true, rewarded: false }];
    const s = summariseLengths(t, [true, true, false, true]);
    expect(s.accuracy).toBe(0.75);
    expect(s.longShare).toBe(0.75);
    expect(s.bias).toBe(0.25);
  });
});
