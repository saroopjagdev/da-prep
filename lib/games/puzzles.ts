// Rules for the puzzle-style practice games reported for HireVue (Shapedance, Pathfinder, Puzzlepicture, Singularity),
// Aon (Motion) and Arctic Shores (Order, Token Search, Balance). Pure, so it can be tested. Prep sites describe these
// games; no provider publishes rules, timing or scoring, so these follow the descriptions. See docs/research/game-assessments.md.
import { rng } from "@/lib/assess/rng";

/* ---------------------------------------------------------------- Shapedance (find every card with the same pattern, even turned) */

export const DANCE = { size: 4, cells: 5, seconds: 180 } as const;

const turnCell = (c: number, size: number) => (c % size) * size + (size - 1 - Math.floor(c / size));
const sortNum = (a: number[]) => [...a].sort((x, y) => x - y);

/** A pattern of filled cells turned a quarter turn clockwise `k` times. */
export function turnPattern(cells: number[], k: number, size: number = DANCE.size): number[] {
  let out = [...cells];
  for (let i = 0; i < (((k % 4) + 4) % 4); i++) out = out.map((c) => turnCell(c, size));
  return sortNum(out);
}
export const samePattern = (a: number[], b: number[]) => a.length === b.length && sortNum(a).every((v, i) => v === sortNum(b)[i]);
export const isTurnOf = (a: number[], b: number[]) => [0, 1, 2, 3].some((k) => samePattern(turnPattern(a, k), b));

export type DanceCard = { cells: number[]; match: boolean; turns: number };
export type DanceRound = { target: number[]; cards: DanceCard[] };

/** A target pattern and 4 to 9 cards. Matches are the target turned; the rest have one cell moved so they are not a turn of it. */
export function danceRound(seed: number, level: number): DanceRound {
  const r = rng(seed * 53 + level * 7727);
  const all = Array.from({ length: DANCE.size * DANCE.size }, (_, i) => i);
  for (let attempt = 0; attempt < 500; attempt++) {
    const target = sortNum(r.shuffle(all).slice(0, DANCE.cells));
    if ([1, 2, 3].some((k) => samePattern(turnPattern(target, k), target))) continue;
    const count = Math.min(9, 4 + level);
    const matches = Math.max(1, Math.min(count - 1, r.int(1, Math.ceil(count / 2))));
    const cards: DanceCard[] = [];
    for (let i = 0; i < matches; i++) {
      const turns = r.int(0, 3);
      cards.push({ cells: turnPattern(target, turns), match: true, turns });
    }
    let guard = 0;
    while (cards.length < count && guard++ < 400) {
      const keep = r.shuffle(target).slice(1);
      const empty = all.filter((c) => !target.includes(c));
      const cells = sortNum([...keep, r.pick(empty)]);
      if (isTurnOf(target, cells) || cards.some((c) => samePattern(c.cells, cells))) continue;
      cards.push({ cells: turnPattern(cells, r.int(0, 3)), match: false, turns: 0 });
    }
    if (cards.length === count) return { target, cards: r.shuffle(cards) };
  }
  throw new Error("Could not build a shapedance round");
}

export const danceCorrect = (round: DanceRound, picked: number[]) => round.cards.every((c, i) => c.match === picked.includes(i));

/* ---------------------------------------------------------------- Pathfinder (turn tiles to join the two ends) */

export type TileType = "straight" | "corner";
export type Tile = { type: TileType; rot: number };
/** Open sides as bits: north 1, east 2, south 4, west 8. */
export const N = 1, E = 2, S = 4, W = 8;

const turnSides = (s: number, k: number) => {
  const m = ((k % 4) + 4) % 4;
  return ((s << m) | (s >> (4 - m))) & 15;
};
export const tileSides = (t: Tile) => turnSides(t.type === "straight" ? E | W : N | E, t.rot);

/** Is there an unbroken route from the left edge of the start row to the right edge of the end row? */
export function pathJoined(grid: Tile[][], startRow: number, endRow: number): boolean {
  const n = grid.length;
  if (!(tileSides(grid[startRow][0]) & W)) return false;
  const seen = new Set<string>();
  const stack: [number, number][] = [[startRow, 0]];
  while (stack.length) {
    const [row, col] = stack.pop()!;
    const key = `${row},${col}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const sides = tileSides(grid[row][col]);
    if (row === endRow && col === n - 1 && sides & E) return true;
    const next: [number, number, number, number][] = [
      [row - 1, col, N, S],
      [row + 1, col, S, N],
      [row, col + 1, E, W],
      [row, col - 1, W, E],
    ];
    for (const [nr, nc, mine, theirs] of next) if (nr >= 0 && nr < n && nc >= 0 && nc < n && sides & mine && tileSides(grid[nr][nc]) & theirs) stack.push([nr, nc]);
  }
  return false;
}

export type PathPuzzle = { grid: Tile[][]; startRow: number; endRow: number; solution: Tile[][] };

/** A route from the left edge to the right edge on an n by n board, with every tile then turned at random. Size grows with level (3 to 5). */
export function pathPuzzle(seed: number, level: number): PathPuzzle {
  const r = rng(seed * 71 + level * 5851);
  const n = Math.min(5, 3 + Math.floor(level / 2));
  for (let attempt = 0; attempt < 200; attempt++) {
    const startRow = r.int(0, n - 1);
    const cells: [number, number][] = [[startRow, 0]];
    let row = startRow;
    for (let col = 0; col < n; col++) {
      const target = r.int(0, n - 1);
      while (row !== target) {
        row += row < target ? 1 : -1;
        cells.push([row, col]);
      }
      if (col < n - 1) cells.push([row, col + 1]);
    }
    const endRow = row;
    const solution: Tile[][] = Array.from({ length: n }, () => Array.from({ length: n }, () => ({ type: r.pick(["straight", "corner"] as const), rot: r.int(0, 3) })));
    const onPath = new Set<string>();
    cells.forEach(([cr, cc], i) => {
      onPath.add(`${cr},${cc}`);
      const prev = i === 0 ? null : cells[i - 1];
      const next = i === cells.length - 1 ? null : cells[i + 1];
      const side = (to: [number, number] | null, dflt: number) => (to === null ? dflt : to[0] < cr ? N : to[0] > cr ? S : to[1] > cc ? E : W);
      const sides = side(prev, W) | side(next, E);
      const type: TileType = sides === (E | W) || sides === (N | S) ? "straight" : "corner";
      const rot = [0, 1, 2, 3].find((k) => tileSides({ type, rot: k }) === sides);
      if (rot === undefined) throw new Error("No rotation for tile");
      solution[cr][cc] = { type, rot };
    });
    const grid = solution.map((rowTiles, tr) => rowTiles.map((t, tc) => (onPath.has(`${tr},${tc}`) ? { ...t, rot: r.int(0, 3) } : t)));
    if (cells.length >= n + 1 && !pathJoined(grid, startRow, endRow)) return { grid, startRow, endRow, solution };
  }
  throw new Error("Could not build a path puzzle");
}

/* ---------------------------------------------------------------- Puzzlepicture (remember, then rebuild) */

export const PICTURE = { size: 3, colours: 6, shapes: 4, studySeconds: 6 } as const;
export type PictureCell = { colour: number; shape: number };

/** Nine pieces, each a different colour and shape pair, in their right places. */
export function pictureSlots(seed: number): PictureCell[] {
  const r = rng(seed);
  const pairs = r.shuffle(Array.from({ length: PICTURE.colours * PICTURE.shapes }, (_, i) => ({ colour: i % PICTURE.colours, shape: Math.floor(i / PICTURE.colours) })));
  return pairs.slice(0, PICTURE.size * PICTURE.size);
}
/** The order the pieces are offered in. Never the right order. */
export function pictureTray(seed: number): number[] {
  const r = rng(seed + 12345);
  const ids = Array.from({ length: PICTURE.size * PICTURE.size }, (_, i) => i);
  for (let attempt = 0; attempt < 50; attempt++) {
    const t = r.shuffle(ids);
    if (t.every((v, i) => v !== i)) return t;
  }
  return [...ids.slice(1), ids[0]];
}
export const piecesInPlace = (placed: (number | null)[]) => placed.filter((p, i) => p === i).length;

/* ---------------------------------------------------------------- Singularity (find the one that is different) */

export type OddAttribute = "shape" | "colour" | "turn";
export type OddItem = { shape: number; colour: number; turn: number };
export type OddRound = { items: OddItem[]; odd: number; attribute: OddAttribute };

/** 4 to 16 shapes, all alike but one that differs in one way. Later levels use quieter differences (a small turn, a close colour). */
export function singularityRound(seed: number, level: number): OddRound {
  const r = rng(seed * 89 + level * 3571);
  const n = Math.min(16, 4 + level * 2);
  const attribute = r.pick(["shape", "colour", "turn"] as const);
  // Shape 5 is an arrow, the only one a small turn is visible on, so turn rounds always use it.
  const base: OddItem = { shape: attribute === "turn" ? 5 : r.int(0, 4), colour: r.int(0, 7), turn: r.int(0, 7) };
  const odd = r.int(0, n - 1);
  const items = Array.from({ length: n }, () => ({ ...base }));
  const bump = level >= 6 ? 1 : level >= 3 ? 2 : 4;
  if (attribute === "shape") items[odd].shape = (base.shape + r.int(1, 4)) % 5;
  if (attribute === "colour") items[odd].colour = (base.colour + bump) % 8;
  if (attribute === "turn") items[odd].turn = (base.turn + bump) % 8;
  return { items, odd, attribute };
}

/* ---------------------------------------------------------------- Motion (slide the blocks so the ball reaches the exit) */

export const MOTION = { size: 5, seconds: 360 } as const;
export type Block = { r: number; c: number; len: number; vertical: boolean };
/** Block 0 is the ball (length 1, moves along its row). The exit is the right edge of the ball's row. */
export type MotionBoard = { blocks: Block[]; exitRow: number };

const cellsOf = (b: Block) => Array.from({ length: b.len }, (_, i) => (b.vertical ? [b.r + i, b.c] : [b.r, b.c + i]) as [number, number]);

export function occupied(blocks: Block[]): Set<string> {
  const s = new Set<string>();
  for (const b of blocks) for (const [r, c] of cellsOf(b)) s.add(`${r},${c}`);
  return s;
}

/** The board after sliding block `i` one cell by `step` (-1 or 1) along its axis, or null if something is in the way. */
export function slide(blocks: Block[], i: number, step: -1 | 1): Block[] | null {
  const b = blocks[i];
  const moved: Block = b.vertical ? { ...b, r: b.r + step } : { ...b, c: b.c + step };
  if (moved.r < 0 || moved.c < 0 || (moved.vertical ? moved.r + moved.len > MOTION.size : moved.c + moved.len > MOTION.size)) return null;
  const others = occupied(blocks.filter((_, k) => k !== i));
  if (cellsOf(moved).some(([r, c]) => others.has(`${r},${c}`))) return null;
  return blocks.map((x, k) => (k === i ? moved : x));
}

export const ballOut = (blocks: Block[]) => blocks[0].c === MOTION.size - 1;
const keyOf = (blocks: Block[]) => blocks.map((b) => `${b.r}.${b.c}`).join("|");

/** Fewest single-cell slides to get the ball to the exit, or null if the board cannot be solved (searching at most `limit` boards). */
export function motionSolve(blocks: Block[], limit = 40000): number | null {
  let frontier = [blocks];
  const seen = new Set([keyOf(blocks)]);
  for (let d = 0; frontier.length; d++) {
    const next: Block[][] = [];
    for (const s of frontier) {
      if (ballOut(s)) return d;
      for (let i = 0; i < s.length; i++)
        for (const step of [-1, 1] as const) {
          const n = slide(s, i, step);
          if (n && !seen.has(keyOf(n))) {
            seen.add(keyOf(n));
            next.push(n);
          }
        }
      if (seen.size > limit) return null;
    }
    frontier = next;
  }
  return null;
}

/** A solvable board needing about `steps` slides (found by trying random boards, so close to rather than exactly that number). */
export function motionBoard(seed: number, steps: number): { board: MotionBoard; best: number } {
  const r = rng(seed * 101 + steps * 9973);
  const exitRow = 2;
  let fallback: { board: MotionBoard; best: number } | null = null;
  for (let attempt = 0; attempt < 400; attempt++) {
    const blocks: Block[] = [{ r: exitRow, c: r.int(0, 1), len: 1, vertical: false }];
    const taken = occupied(blocks);
    const want = r.int(4, 7);
    for (let tries = 0; blocks.length < want + 1 && tries < 60; tries++) {
      const vertical = r.next() < 0.6;
      const len = r.next() < 0.8 ? 2 : 3;
      const b: Block = { r: r.int(0, MOTION.size - (vertical ? len : 1)), c: r.int(0, MOTION.size - (vertical ? 1 : len)), len, vertical };
      if (!vertical && b.r === exitRow) continue;
      if (cellsOf(b).some(([rr, cc]) => taken.has(`${rr},${cc}`))) continue;
      cellsOf(b).forEach(([rr, cc]) => taken.add(`${rr},${cc}`));
      blocks.push(b);
    }
    const best = motionSolve(blocks);
    if (best === null || best < 2) continue;
    const found = { board: { blocks, exitRow }, best };
    if (best >= steps && best <= steps + 2) return found;
    if (!fallback || Math.abs(best - steps) < Math.abs(fallback.best - steps)) fallback = found;
  }
  if (!fallback) throw new Error("Could not build a motion board");
  return fallback;
}

/* ---------------------------------------------------------------- Order (work out the rule, build the fourth frame) */

export const ORDER_ATTRIBUTES = { colour: 5, size: 3, turn: 4, place: 4 } as const;
export type OrderAttribute = keyof typeof ORDER_ATTRIBUTES;
export type Frame = Record<OrderAttribute, number>;
export type OrderItem = { frames: Frame[]; answer: Frame; changing: OrderAttribute[] };

/** Three frames in which some attributes step on by a fixed amount each time and the rest stay put; build the fourth. More attributes change at higher levels. */
export function orderItem(seed: number, level: number): OrderItem {
  const r = rng(seed * 61 + level * 4409);
  const names = Object.keys(ORDER_ATTRIBUTES) as OrderAttribute[];
  const changing = r.shuffle(names).slice(0, Math.min(4, 1 + Math.floor(level / 2)));
  const start = {} as Frame;
  const step = {} as Record<OrderAttribute, number>;
  for (const a of names) {
    start[a] = r.int(0, ORDER_ATTRIBUTES[a] - 1);
    step[a] = changing.includes(a) ? r.pick([1, ORDER_ATTRIBUTES[a] - 1]) : 0;
  }
  const at = (i: number) => Object.fromEntries(names.map((a) => [a, (start[a] + step[a] * i) % ORDER_ATTRIBUTES[a]])) as Frame;
  return { frames: [at(0), at(1), at(2)], answer: at(3), changing };
}

export const orderCorrect = (item: OrderItem, built: Frame) => (Object.keys(ORDER_ATTRIBUTES) as OrderAttribute[]).every((a) => built[a] === item.answer[a]);

/* ---------------------------------------------------------------- Token search (find each token once, never re-check a box) */

export const TOKEN_LEVELS = [3, 4, 5, 6, 8] as const;
export const TOKEN_LIVES = 3;

/** The box each token hides in, in order. Every box holds a token once, so n boxes means n tokens. */
export function tokenOrder(seed: number, level: number): number[] {
  const n = TOKEN_LEVELS[Math.min(level, TOKEN_LEVELS.length - 1)];
  return rng(seed * 43 + level * 6007).shuffle(Array.from({ length: n }, (_, i) => i));
}

/** What opening `box` shows once `found` tokens have been collected: the next token, an empty box, or a box that already held one (a mistake). */
export function searchResult(order: number[], found: number, box: number): "token" | "empty" | "repeat" {
  if (order.indexOf(box) < found) return "repeat";
  return order[found] === box ? "token" : "empty";
}

/* ---------------------------------------------------------------- Balance (infer hidden weights, balance the scales) */

export type Weight = "circle" | "square" | "triangle";
export const WEIGHTS: Weight[] = ["circle", "square", "triangle"];
export type Pan = Record<Weight, number>;
export type BalanceRound = { weights: Pan; references: { left: Pan; right: Pan }[]; left: Pan };

const pan = (c = 0, s = 0, t = 0): Pan => ({ circle: c, square: s, triangle: t });
export const panWeight = (p: Pan, w: Pan) => WEIGHTS.reduce((sum, k) => sum + p[k] * w[k], 0);

/** Circle weighs 1; square and triangle weigh whole numbers of circles. Two reference scales (balanced) reveal them; balance the third. */
export function balanceRound(seed: number, level: number): BalanceRound {
  const r = rng(seed * 37 + level * 8191);
  const sq = r.int(2, 3 + Math.min(level, 3));
  let tr = r.int(2, 4 + Math.min(level, 3));
  if (tr === sq) tr += 1;
  const weights = pan(1, sq, tr);
  const references = [
    { left: pan(0, 1), right: pan(sq) },
    { left: pan(0, 0, 1), right: tr > sq ? pan(tr - sq, 1) : pan(tr) },
  ];
  const left = pan(r.int(0, 2), r.int(0, 2), r.int(1, 2));
  if (left.circle + left.square === 0) left.circle = 1;
  return { weights, references, left };
}

export const balanced = (round: BalanceRound, right: Pan) => panWeight(round.left, round.weights) === panWeight(right, round.weights);
