"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameStage, Key, StageButton, useKeys } from "@/components/games/stage";
import type { GameProps } from "@/components/games/types";
import {
  DANCE,
  MOTION,
  PICTURE,
  ballOut,
  danceCorrect,
  danceRound,
  motionBoard,
  pathJoined,
  pathPuzzle,
  pictureSlots,
  pictureTray,
  piecesInPlace,
  singularityRound,
  slide,
  tileSides,
  type Block,
  type PictureCell,
} from "@/lib/games/puzzles";

const clock = () => performance.now();
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** A countdown for a whole game. Calls `onEnd` once at zero. */
function useCountdown(total: number, onEnd: () => void) {
  const [left, setLeft] = useState(total);
  const begun = useRef(0);
  const ended = useRef(false);
  const endRef = useRef(onEnd);
  useEffect(() => {
    endRef.current = onEnd;
  });
  useEffect(() => {
    begun.current = clock();
    const id = window.setInterval(() => {
      const remaining = total - (clock() - begun.current) / 1000;
      setLeft(Math.max(0, Math.ceil(remaining)));
      if (remaining <= 0 && !ended.current) {
        ended.current = true;
        window.clearInterval(id);
        endRef.current();
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [total]);
  return left;
}

const COLOURS = ["#ef4444", "#f59e0b", "#22c55e", "#06b6d4", "#3b82f6", "#a855f7", "#ec4899", "#94a3b8"];

function ShapeArt({ shape, colour, turn = 0, size = 44 }: { shape: number; colour: number; turn?: number; size?: number }) {
  const f = { fill: COLOURS[colour % COLOURS.length] };
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" style={{ transform: `rotate(${turn * 45}deg)` }}>
      {shape === 0 && <circle cx="50" cy="50" r="38" {...f} />}
      {shape === 1 && <rect x="14" y="14" width="72" height="72" rx="6" {...f} />}
      {shape === 2 && <polygon points="50,10 92,88 8,88" {...f} />}
      {shape === 3 && <polygon points="50,6 94,50 50,94 6,50" {...f} />}
      {shape === 4 && <polygon points="50,6 61,38 95,38 67,58 78,92 50,71 22,92 33,58 5,38 39,38" {...f} />}
      {shape === 5 && <polygon points="50,8 88,52 64,52 64,92 36,92 36,52 12,52" {...f} />}
    </svg>
  );
}

/* ------------------------------------------------------------------ Shapedance */

function Dots({ cells, size = DANCE.size, px = 16, colour = "#0f172a" }: { cells: number[]; size?: number; px?: number; colour?: string }) {
  return (
    <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${size}, ${px}px)` }} aria-hidden="true">
      {Array.from({ length: size * size }, (_, i) => (
        <span key={i} style={{ width: px, height: px, background: cells.includes(i) ? colour : "#e2e8f0" }} className="rounded-sm" />
      ))}
    </div>
  );
}

/** Find every card with the same pattern as the target, even when it has been turned (and, later, while it spins). Press Compare. */
export function Shapedance({ seed, onFinish }: GameProps) {
  const [level, setLevel] = useState(0);
  const [roundNo, setRoundNo] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [note, setNote] = useState("");
  const stats = useRef({ right: 0, wrong: 0, best: 0 });
  const round = useMemo(() => danceRound(seed + roundNo * 17, level), [seed, roundNo, level]);
  const left = useCountdown(DANCE.seconds, () =>
    onFinish({
      headline: `Reached level ${stats.current.best + 1}`,
      stats: [
        { label: "Highest level", value: String(stats.current.best + 1) },
        { label: "Rounds right", value: String(stats.current.right) },
        { label: "Rounds wrong", value: String(stats.current.wrong) },
      ],
      reading: [stats.current.wrong > stats.current.right ? "More rounds wrong than right: turn the target in your head one quarter at a time before you compare." : "Mostly right: you matched turned patterns reliably.", "More cards and spinning make each level harder, and a wrong answer drops you a level."],
    }),
  );

  function compare() {
    const ok = danceCorrect(round, picked);
    const next = ok ? level + 1 : Math.max(0, level - 1);
    if (ok) stats.current.right++;
    else stats.current.wrong++;
    stats.current.best = Math.max(stats.current.best, next);
    setNote(ok ? "Correct." : "Not quite.");
    setPicked([]);
    setLevel(next);
    setRoundNo((n) => n + 1);
  }

  return (
    <GameStage title="Shapedance" left={`Level ${level + 1}`} right={mmss(left)} progress={1 - left / DANCE.seconds} status={note || "Pick every card that is the target pattern, however it is turned."}>
      <div className="space-y-5">
        <div className="mx-auto w-fit rounded-xl bg-white p-3">
          <p className="mb-1 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">Target</p>
          <Dots cells={round.target} colour="#0f766e" px={20} />
        </div>
        <div className="mx-auto grid max-w-md grid-cols-3 gap-3">
          {round.cards.map((c, i) => (
            <button key={i} type="button" onClick={() => setPicked(picked.includes(i) ? picked.filter((x) => x !== i) : [...picked, i])} aria-pressed={picked.includes(i)} aria-label={`Card ${i + 1}`} className={`grid place-items-center rounded-xl bg-white p-3 ring-4 ${picked.includes(i) ? "ring-brand-500" : "ring-transparent"}`}>
              <div style={level >= 3 ? { animation: `spin ${14 - Math.min(level, 8)}s linear infinite` } : undefined}>
                <Dots cells={c.cells} />
              </div>
            </button>
          ))}
        </div>
        <div className="flex justify-center">
          <StageButton kind="primary" onClick={compare}>
            Compare
          </StageButton>
        </div>
      </div>
    </GameStage>
  );
}

/* ------------------------------------------------------------------ Pathfinder */

const PATH_SECONDS = 300;

function TileArt({ sides }: { sides: number }) {
  const ends: [number, number, number][] = [
    [1, 20, 0],
    [2, 40, 20],
    [4, 20, 40],
    [8, 0, 20],
  ];
  return (
    <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
      {ends.map(([bit, x, y]) => sides & bit && <line key={bit} x1="20" y1="20" x2={x} y2={y} stroke="#fbbf24" strokeWidth="7" strokeLinecap="round" />)}
      <circle cx="20" cy="20" r="4.5" fill="#fbbf24" />
    </svg>
  );
}

/** Turn the tiles so they make one unbroken route from the arrow on the left to the marker on the right. */
export function Pathfinder({ seed, onFinish }: GameProps) {
  const [level, setLevel] = useState(0);
  const puzzle = useMemo(() => pathPuzzle(seed, level), [seed, level]);
  const [grid, setGrid] = useState(puzzle.grid);
  const [turns, setTurns] = useState(0);
  const stats = useRef({ solved: 0, turns: 0 });
  const left = useCountdown(PATH_SECONDS, () =>
    onFinish({
      headline: `${stats.current.solved} route${stats.current.solved === 1 ? "" : "s"} joined`,
      stats: [
        { label: "Routes joined", value: String(stats.current.solved) },
        { label: "Tiles turned in total", value: String(stats.current.turns) },
        { label: "Turns per route", value: stats.current.solved ? (stats.current.turns / stats.current.solved).toFixed(1) : "none" },
      ],
      reading: ["Fewer turns means you planned the route before touching the tiles. Start from the ends and work inwards.", "The board gets bigger as you solve more routes."],
    }),
  );

  function turn(r: number, c: number) {
    const next = grid.map((row, ri) => row.map((t, ci) => (ri === r && ci === c ? { ...t, rot: (t.rot + 1) % 4 } : t)));
    setTurns(turns + 1);
    stats.current.turns++;
    if (pathJoined(next, puzzle.startRow, puzzle.endRow)) {
      stats.current.solved++;
      const nextLevel = level + 1;
      setLevel(nextLevel);
      setGrid(pathPuzzle(seed, nextLevel).grid);
      setTurns(0);
    } else setGrid(next);
  }
  const n = grid.length;
  return (
    <GameStage title="Pathfinder" left={`Route ${level + 1}`} right={`${mmss(left)} · ${turns} turns`} progress={1 - left / PATH_SECONDS} status="Click a tile to turn it. Join the arrow to the marker.">
      <div className="mx-auto flex max-w-sm items-center gap-2">
        <span className="w-6 text-2xl text-teal-300" style={{ marginTop: `${puzzle.startRow * 5.6 - (n - 1) * 2.8}rem` }} aria-hidden="true">
          ▶
        </span>
        <div className="grid flex-1 gap-1" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
          {grid.map((row, r) =>
            row.map((t, c) => (
              <button key={`${r}-${c}`} type="button" onClick={() => turn(r, c)} aria-label={`Tile ${r + 1},${c + 1}: turn`} className="aspect-square rounded-lg bg-white/10 ring-1 ring-white/20 hover:bg-white/20">
                <TileArt sides={tileSides(t)} />
              </button>
            )),
          )}
        </div>
        <span className="w-6 text-2xl text-rose-300" style={{ marginTop: `${puzzle.endRow * 5.6 - (n - 1) * 2.8}rem` }} aria-hidden="true">
          ◎
        </span>
      </div>
    </GameStage>
  );
}

/* ------------------------------------------------------------------ Puzzlepicture */

const PICTURE_ROUNDS = 2;

function Piece({ cell, size = 52 }: { cell: PictureCell; size?: number }) {
  return (
    <span className="grid place-items-center rounded-lg bg-white" style={{ width: size, height: size }}>
      <ShapeArt shape={cell.shape} colour={cell.colour} size={size - 12} />
    </span>
  );
}

/** Study the picture, then put the scattered pieces back where they were. */
export function Puzzlepicture({ seed, onFinish }: GameProps) {
  const [round, setRound] = useState(0);
  const slots = useMemo(() => pictureSlots(seed + round * 31), [seed, round]);
  const tray = useMemo(() => pictureTray(seed + round * 31), [seed, round]);
  const [study, setStudy] = useState<number>(PICTURE.studySeconds);
  const [placed, setPlaced] = useState<(number | null)[]>(() => Array(9).fill(null));
  const [held, setHeld] = useState<number | null>(null);
  const scores = useRef<number[]>([]);

  useEffect(() => {
    const id = window.setInterval(() => setStudy((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [round]);

  function place(slot: number) {
    if (held === null) {
      if (placed[slot] !== null) {
        const next = [...placed];
        next[slot] = null;
        setPlaced(next);
      }
      return;
    }
    const next = placed.map((p) => (p === held ? null : p));
    next[slot] = held;
    setPlaced(next);
    setHeld(null);
  }
  function done() {
    scores.current.push(piecesInPlace(placed));
    if (scores.current.length >= PICTURE_ROUNDS) {
      const total = scores.current.reduce((a, b) => a + b, 0);
      onFinish({
        headline: `${total} of ${PICTURE_ROUNDS * 9} pieces in the right place`,
        stats: scores.current.map((s, i) => ({ label: `Picture ${i + 1}`, value: `${s} of 9` })),
        reading: [total >= PICTURE_ROUNDS * 7 ? "You held the picture well." : "Try grouping the pieces by row, or by colour, while you study it.", `You had ${PICTURE.studySeconds} seconds to look at each picture.`],
      });
      return;
    }
    setRound(round + 1);
    setPlaced(Array(9).fill(null));
    setHeld(null);
    setStudy(PICTURE.studySeconds);
  }

  const studying = study > 0;
  const inTray = tray.filter((id) => !placed.includes(id));
  return (
    <GameStage title="Puzzlepicture" left={`Picture ${round + 1} of ${PICTURE_ROUNDS}`} right={studying ? `Study: ${study}s` : `${piecesInPlace(placed)} in place`} progress={round / PICTURE_ROUNDS} status={studying ? "Memorise where each piece goes." : held !== null ? "Now choose a space for it." : "Choose a piece, then a space. Choose a placed piece to take it back."}>
      <div className="space-y-4">
        <div className="mx-auto grid w-fit grid-cols-3 gap-1.5 rounded-xl bg-white/10 p-2">
          {Array.from({ length: 9 }, (_, i) => (
            <button key={i} type="button" disabled={studying} onClick={() => place(i)} aria-label={`Space ${i + 1}`} className={`grid h-14 w-14 place-items-center rounded-lg ${placed[i] !== null || studying ? "" : "bg-white/10 ring-1 ring-dashed ring-white/40"}`}>
              {studying ? <Piece cell={slots[i]} /> : placed[i] !== null ? <Piece cell={slots[placed[i]!]} /> : null}
            </button>
          ))}
        </div>
        {!studying && (
          <>
            <div className="flex min-h-14 flex-wrap justify-center gap-2" aria-label="Pieces to place">
              {inTray.map((id) => (
                <button key={id} type="button" onClick={() => setHeld(id)} aria-pressed={held === id} aria-label="Piece" className={`rounded-lg ring-4 ${held === id ? "ring-brand-500" : "ring-transparent"}`}>
                  <Piece cell={slots[id]} />
                </button>
              ))}
            </div>
            <div className="flex justify-center">
              <StageButton kind="primary" onClick={done} disabled={inTray.length > 0}>
                Done
              </StageButton>
            </div>
          </>
        )}
      </div>
    </GameStage>
  );
}

/* ------------------------------------------------------------------ Singularity */

/** Find the one shape that is different from the others. A right answer raises the level; a wrong one lowers it. */
export function Singularity({ seed, onFinish }: GameProps) {
  const [level, setLevel] = useState(0);
  const [roundNo, setRoundNo] = useState(0);
  const [note, setNote] = useState("");
  const stats = useRef({ right: 0, wrong: 0, best: 0 });
  const round = useMemo(() => singularityRound(seed + roundNo * 19, level), [seed, roundNo, level]);
  const left = useCountdown(180, () =>
    onFinish({
      headline: `Reached level ${stats.current.best + 1}`,
      stats: [
        { label: "Highest level", value: String(stats.current.best + 1) },
        { label: "Right", value: String(stats.current.right) },
        { label: "Wrong", value: String(stats.current.wrong) },
      ],
      reading: [stats.current.wrong > stats.current.right / 2 ? "Quite a few wrong picks: at higher levels the difference is a small turn or a close colour, so scan more slowly." : "Few wrong picks: your eye for the odd one out is reliable.", "Later levels use quieter differences, so the same speed gets harder."],
    }),
  );
  function pick(i: number) {
    const ok = i === round.odd;
    const next = ok ? level + 1 : Math.max(0, level - 1);
    if (ok) stats.current.right++;
    else stats.current.wrong++;
    stats.current.best = Math.max(stats.current.best, next);
    setNote(ok ? "Correct." : "That was not the odd one.");
    setLevel(next);
    setRoundNo((n) => n + 1);
  }
  const cols = round.items.length <= 6 ? 3 : round.items.length <= 12 ? 4 : 4;
  return (
    <GameStage title="Singularity" left={`Level ${level + 1}`} right={mmss(left)} progress={1 - left / 180} status={note || "Click the shape that is different from the rest."}>
      <div className="mx-auto grid max-w-sm gap-3 rounded-2xl bg-white p-4" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {round.items.map((it, i) => (
          <button key={i} type="button" onClick={() => pick(i)} aria-label={`Shape ${i + 1}`} className="grid place-items-center rounded-lg py-2 hover:bg-slate-100">
            <ShapeArt shape={it.shape} colour={it.colour} turn={it.turn} size={48} />
          </button>
        ))}
      </div>
    </GameStage>
  );
}

/* ------------------------------------------------------------------ Motion */

const BOARD_STEPS = [3, 4, 5, 6, 7, 8, 9];
const CELL = 56;

/** Slide the blocks out of the way so the ball can roll to the exit on the right, in as few slides as you can. */
export function Motion({ seed, onFinish }: GameProps) {
  const [n, setN] = useState(0);
  const puzzle = useMemo(() => motionBoard(seed + n * 13, BOARD_STEPS[Math.min(n, BOARD_STEPS.length - 1)]), [seed, n]);
  const [blocks, setBlocks] = useState<Block[]>(puzzle.board.blocks);
  const [sel, setSel] = useState(0);
  const [moves, setMoves] = useState(0);
  const [note, setNote] = useState("");
  const stats = useRef<{ boards: number; extra: number }>({ boards: 0, extra: 0 });
  const left = useCountdown(MOTION.seconds, () =>
    onFinish({
      headline: `${stats.current.boards} board${stats.current.boards === 1 ? "" : "s"} solved`,
      stats: [
        { label: "Boards solved", value: String(stats.current.boards) },
        { label: "Slides beyond the fewest possible", value: String(stats.current.extra) },
      ],
      reading: [stats.current.extra === 0 && stats.current.boards ? "Every board in the fewest slides: you planned before you moved." : "Extra slides mean a block had to be moved back. Look at which block is in the ball's way first, and what is stopping it.", "Boards get harder as you solve them."],
    }),
  );

  function go(step: -1 | 1) {
    const next = slide(blocks, sel, step);
    if (!next) return setNote("That block cannot move that way.");
    const m = moves + 1;
    if (ballOut(next)) {
      stats.current.boards++;
      stats.current.extra += Math.max(0, m - puzzle.best);
      const nn = n + 1;
      setN(nn);
      const nextPuzzle = motionBoard(seed + nn * 13, BOARD_STEPS[Math.min(nn, BOARD_STEPS.length - 1)]);
      setBlocks(nextPuzzle.board.blocks);
      setSel(0);
      setMoves(0);
      setNote(`Out in ${m} (fewest: ${puzzle.best}).`);
      return;
    }
    setBlocks(next);
    setMoves(m);
    setNote("");
  }
  const vertical = blocks[sel].vertical;
  useKeys((k) => {
    if (vertical && k === "ArrowUp") go(-1);
    if (vertical && k === "ArrowDown") go(1);
    if (!vertical && k === "ArrowLeft") go(-1);
    if (!vertical && k === "ArrowRight") go(1);
  });
  return (
    <GameStage title="Motion" left={`Board ${n + 1}`} right={`${mmss(left)} · ${moves} slides (fewest: ${puzzle.best})`} progress={1 - left / MOTION.seconds} status={note || "Choose a block, then slide it. Get the ball to the exit."}>
      <div className="mx-auto" style={{ width: CELL * MOTION.size + 40 }}>
        <div className="relative rounded-xl bg-white/10 ring-1 ring-white/20" style={{ width: CELL * MOTION.size, height: CELL * MOTION.size }}>
          {blocks.map((b, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setSel(i)}
              aria-label={i === 0 ? "Ball" : `Block ${i}, ${b.vertical ? "up and down" : "left and right"}`}
              aria-pressed={sel === i}
              className={`absolute rounded-xl transition-all duration-150 ${i === 0 ? "bg-teal-400" : "bg-slate-400"} ${sel === i ? "ring-4 ring-white" : "ring-1 ring-white/40"}`}
              style={{ left: b.c * CELL + 3, top: b.r * CELL + 3, width: (b.vertical ? 1 : b.len) * CELL - 6, height: (b.vertical ? b.len : 1) * CELL - 6, borderRadius: i === 0 ? 999 : undefined }}
            />
          ))}
          <span className="absolute text-xl text-teal-300" style={{ left: CELL * MOTION.size + 6, top: puzzle.board.exitRow * CELL + 14 }} aria-hidden="true">
            ➜
          </span>
        </div>
      </div>
      <div className="mt-4 flex justify-center gap-3">
        {vertical ? (
          <>
            <StageButton onClick={() => go(-1)}>↑ Up <Key>↑</Key></StageButton>
            <StageButton onClick={() => go(1)}>↓ Down <Key>↓</Key></StageButton>
          </>
        ) : (
          <>
            <StageButton onClick={() => go(-1)}>← Left <Key>←</Key></StageButton>
            <StageButton onClick={() => go(1)}>Right → <Key>→</Key></StageButton>
          </>
        )}
      </div>
    </GameStage>
  );
}
