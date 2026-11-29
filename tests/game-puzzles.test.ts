import { describe, expect, it } from "vitest";
import {
  DANCE,
  MOTION,
  ORDER_ATTRIBUTES,
  PICTURE,
  TOKEN_LEVELS,
  ballOut,
  balanceRound,
  balanced,
  danceCorrect,
  danceRound,
  isTurnOf,
  motionBoard,
  motionSolve,
  orderCorrect,
  orderItem,
  panWeight,
  pathJoined,
  pathPuzzle,
  pictureSlots,
  pictureTray,
  piecesInPlace,
  samePattern,
  searchResult,
  singularityRound,
  slide,
  tileSides,
  tokenOrder,
  turnPattern,
  type Block,
  type Tile,
} from "@/lib/games/puzzles";

describe("shapedance", () => {
  it("turns a pattern a quarter at a time and comes back after four turns", () => {
    const p = [0, 1, 6, 9, 14];
    expect(turnPattern(p, 4)).toEqual([...p].sort((a, b) => a - b));
    expect(turnPattern(turnPattern(p, 1), 3)).toEqual([...p].sort((a, b) => a - b));
    expect(isTurnOf(p, turnPattern(p, 2))).toBe(true);
  });
  it("builds rounds whose matches are turns of the target and whose other cards are not", () => {
    for (let level = 0; level < 8; level++)
      for (const seed of [1, 2, 3, 4]) {
        const round = danceRound(seed, level);
        expect(round.cards.length).toBeGreaterThanOrEqual(4);
        expect(round.cards.length).toBeLessThanOrEqual(9);
        expect(round.cards.some((c) => c.match)).toBe(true);
        expect(round.cards.some((c) => !c.match)).toBe(true);
        for (const c of round.cards) {
          expect(c.cells).toHaveLength(DANCE.cells);
          expect(isTurnOf(round.target, c.cells)).toBe(c.match);
        }
        const picked = round.cards.flatMap((c, i) => (c.match ? [i] : []));
        expect(danceCorrect(round, picked)).toBe(true);
        expect(danceCorrect(round, [])).toBe(false);
        expect(samePattern(round.target, round.target)).toBe(true);
      }
  });
});

describe("pathfinder", () => {
  it("opens the right sides for straight and corner tiles as they are turned", () => {
    expect(tileSides({ type: "straight", rot: 0 })).toBe(2 | 8);
    expect(tileSides({ type: "straight", rot: 1 })).toBe(1 | 4);
    expect(tileSides({ type: "straight", rot: 2 })).toBe(2 | 8);
    expect(tileSides({ type: "corner", rot: 0 })).toBe(1 | 2);
    expect(tileSides({ type: "corner", rot: 1 })).toBe(2 | 4);
    expect(tileSides({ type: "corner", rot: 3 })).toBe(8 | 1);
  });
  it("makes puzzles that are solved by their own solution and not as given", () => {
    for (let level = 0; level < 7; level++)
      for (const seed of [1, 2, 3]) {
        const p = pathPuzzle(seed, level);
        expect(pathJoined(p.solution, p.startRow, p.endRow)).toBe(true);
        expect(pathJoined(p.grid, p.startRow, p.endRow)).toBe(false);
        expect(p.grid.length).toBeGreaterThanOrEqual(3);
        expect(p.grid.length).toBeLessThanOrEqual(5);
      }
  });
  it("joins a plain straight row and breaks when one tile is turned", () => {
    const row: Tile[][] = [[{ type: "straight", rot: 0 }, { type: "straight", rot: 0 }, { type: "straight", rot: 0 }], ...[1, 2].map(() => [{ type: "corner", rot: 0 }, { type: "corner", rot: 0 }, { type: "corner", rot: 0 }] as Tile[])];
    expect(pathJoined(row, 0, 0)).toBe(true);
    row[0][1] = { type: "straight", rot: 1 };
    expect(pathJoined(row, 0, 0)).toBe(false);
  });
});

describe("puzzlepicture", () => {
  it("has nine different pieces and a tray that never starts in the right order", () => {
    for (const seed of [1, 2, 3, 99]) {
      const slots = pictureSlots(seed);
      expect(slots).toHaveLength(PICTURE.size * PICTURE.size);
      expect(new Set(slots.map((s) => `${s.colour}.${s.shape}`)).size).toBe(9);
      const tray = pictureTray(seed);
      expect([...tray].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
      expect(tray.every((v, i) => v !== i)).toBe(true);
    }
  });
  it("counts the pieces in the right place", () => {
    expect(piecesInPlace([0, 1, 2, null, 4, 8, 6, 7, 5])).toBe(6);
  });
});

describe("singularity", () => {
  it("has exactly one item that differs, in the stated way, more of them at higher levels", () => {
    for (let level = 0; level < 10; level++) {
      const r = singularityRound(7, level);
      const base = r.items[r.odd === 0 ? 1 : 0];
      const diff = r.items.filter((x) => x.shape !== base.shape || x.colour !== base.colour || x.turn !== base.turn);
      expect(diff).toHaveLength(1);
      expect(r.items[r.odd]).toBe(diff[0]);
      expect(r.items[r.odd][r.attribute]).not.toBe(base[r.attribute]);
      expect(r.items.length).toBe(Math.min(16, 4 + level * 2));
    }
  });
});

describe("motion", () => {
  const blocks: Block[] = [
    { r: 2, c: 0, len: 1, vertical: false },
    { r: 1, c: 2, len: 2, vertical: true },
  ];
  it("slides a block only along its own axis and not through others or off the board", () => {
    expect(slide(blocks, 0, -1)).toBeNull();
    expect(slide(blocks, 0, 1)![0].c).toBe(1);
    expect(slide(blocks, 1, 1)![1].r).toBe(2);
    expect(slide(slide(blocks, 0, 1)!, 0, 1)).toBeNull();
  });
  it("solves a board by search and says unsolvable when it cannot be", () => {
    expect(motionSolve(blocks)).toBe(5);
    const open: Block[] = [{ r: 2, c: 0, len: 1, vertical: false }];
    expect(motionSolve(open)).toBe(MOTION.size - 1);
    expect(ballOut(open)).toBe(false);
    expect(ballOut([{ r: 2, c: MOTION.size - 1, len: 1, vertical: false }])).toBe(true);
    const boxed: Block[] = [{ r: 2, c: 0, len: 1, vertical: false }, { r: 0, c: 1, len: 3, vertical: true }, { r: 3, c: 1, len: 2, vertical: true }];
    expect(motionSolve(boxed)).toBeNull();
  });
  it("builds solvable boards close to the steps asked for", () => {
    for (const steps of [3, 5, 8]) {
      const { board, best } = motionBoard(4, steps);
      expect(best).toBeGreaterThanOrEqual(2);
      expect(motionSolve(board.blocks)).toBe(best);
    }
  });
});

describe("order", () => {
  it("steps each changing attribute by a fixed amount and leaves the rest alone", () => {
    for (let level = 0; level < 8; level++) {
      const item = orderItem(5, level);
      expect(item.changing.length).toBe(Math.min(4, 1 + Math.floor(level / 2)));
      for (const a of Object.keys(ORDER_ATTRIBUTES) as (keyof typeof ORDER_ATTRIBUTES)[]) {
        const n = ORDER_ATTRIBUTES[a];
        const [f0, f1, f2] = item.frames;
        const step = (f1[a] - f0[a] + n) % n;
        expect((f2[a] - f1[a] + n) % n).toBe(step);
        expect((item.answer[a] - f2[a] + n) % n).toBe(step);
        if (!item.changing.includes(a)) expect(step).toBe(0);
      }
      expect(orderCorrect(item, item.answer)).toBe(true);
      expect(orderCorrect(item, { ...item.answer, colour: (item.answer.colour + 1) % 5 })).toBe(false);
    }
  });
});

describe("token search", () => {
  it("hides each token in a different box, with more boxes at each level", () => {
    TOKEN_LEVELS.forEach((n, level) => {
      const order = tokenOrder(3, level);
      expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i));
    });
  });
  it("tells a token from an empty box, and flags a box that already held one", () => {
    const order = [2, 0, 1];
    expect(searchResult(order, 0, 2)).toBe("token");
    expect(searchResult(order, 0, 0)).toBe("empty");
    expect(searchResult(order, 1, 2)).toBe("repeat");
    expect(searchResult(order, 1, 0)).toBe("token");
    expect(searchResult(order, 1, 1)).toBe("empty");
  });
});

describe("balance", () => {
  it("makes reference scales that balance with the hidden weights, and a left pan that can be matched", () => {
    for (let level = 0; level < 6; level++)
      for (const seed of [1, 2, 3, 4]) {
        const r = balanceRound(seed, level);
        for (const ref of r.references) expect(panWeight(ref.left, r.weights)).toBe(panWeight(ref.right, r.weights));
        expect(r.weights.square).not.toBe(r.weights.triangle);
        const total = panWeight(r.left, r.weights);
        expect(balanced(r, { circle: total, square: 0, triangle: 0 })).toBe(true);
        expect(balanced(r, { circle: total + 1, square: 0, triangle: 0 })).toBe(false);
      }
  });
});
