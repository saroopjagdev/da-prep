"use client";

import { useMemo, useRef, useState } from "react";
import { GameStage, StageButton } from "@/components/games/stage";
import type { GameProps } from "@/components/games/types";
import { ORDER_ATTRIBUTES, TOKEN_LEVELS, TOKEN_LIVES, WEIGHTS, balanceRound, balanced, orderCorrect, orderItem, searchResult, tokenOrder, type Frame, type OrderAttribute, type Pan, type Weight } from "@/lib/games/puzzles";

/* ------------------------------------------------------------------ Order */

const ORDER_ITEMS = 8;
const ORDER_COLOURS = ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7"];
const SPOTS: [number, number][] = [
  [26, 26],
  [74, 26],
  [26, 74],
  [74, 74],
];
const SCALE = [0.6, 0.85, 1.1];

function FrameArt({ f, px = 96 }: { f: Frame; px?: number }) {
  const [x, y] = SPOTS[f.place];
  return (
    <svg viewBox="0 0 100 100" width={px} height={px} role="img" aria-label="A frame with one shape in it" className="rounded-lg bg-white">
      <g transform={`translate(${x} ${y}) rotate(${f.turn * 90}) scale(${SCALE[f.size]})`}>
        <polygon points="0,-20 15,16 -15,16" fill={ORDER_COLOURS[f.colour]} />
        <circle cx="0" cy="6" r="3.5" fill="#fff" opacity="0.85" />
      </g>
    </svg>
  );
}

const LABELS: Record<OrderAttribute, string> = { colour: "Colour", size: "Size", turn: "Turn", place: "Place" };

/** Three frames change by rules. Work out each rule and build the fourth frame. */
export function Order({ seed, onFinish }: GameProps) {
  const [i, setI] = useState(0);
  const item = useMemo(() => orderItem(seed + i * 23, i), [seed, i]);
  const [built, setBuilt] = useState<Frame>({ colour: 0, size: 1, turn: 0, place: 0 });
  const right = useRef<{ ok: boolean; changing: number }[]>([]);
  const [note, setNote] = useState("");

  function submit() {
    right.current.push({ ok: orderCorrect(item, built), changing: item.changing.length });
    setNote(right.current.at(-1)!.ok ? "Right." : "Not that one.");
    if (right.current.length >= ORDER_ITEMS) {
      const rows = right.current;
      const ok = rows.filter((r) => r.ok).length;
      const hard = rows.filter((r) => r.changing >= 3);
      onFinish({
        headline: `${ok} of ${rows.length} frames right`,
        stats: [
          { label: "Right", value: `${ok} of ${rows.length}` },
          { label: "With three or four changing features", value: `${hard.filter((r) => r.ok).length} of ${hard.length}` },
        ],
        reading: [ok >= 6 ? "You worked out the rules reliably." : "Check one feature at a time across the three frames: write down how colour, size, turn and place each change from frame to frame.", "Each frame is built from four features. Some stay the same and some change by the same step each time."],
      });
      return;
    }
    setI(i + 1);
    setBuilt({ colour: 0, size: 1, turn: 0, place: 0 });
  }

  return (
    <GameStage title="Order" left={`Item ${i + 1} of ${ORDER_ITEMS}`} progress={i / ORDER_ITEMS} status={note || "Work out how each feature changes, then build the fourth frame."}>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-center gap-3">
          {item.frames.map((f, k) => (
            <FrameArt key={k} f={f} />
          ))}
          <span className="text-2xl text-white/70" aria-hidden="true">
            →
          </span>
          <FrameArt f={built} />
        </div>
        <div className="mx-auto grid max-w-md gap-3">
          {(Object.keys(ORDER_ATTRIBUTES) as OrderAttribute[]).map((a) => (
            <div key={a} className="flex items-center gap-2">
              <span className="w-14 text-xs font-semibold uppercase tracking-wide text-white/70">{LABELS[a]}</span>
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: ORDER_ATTRIBUTES[a] }, (_, v) => (
                  <button key={v} type="button" onClick={() => setBuilt({ ...built, [a]: v })} aria-pressed={built[a] === v} aria-label={`${LABELS[a]} ${v + 1}`} className={`rounded-lg p-0.5 ring-2 ${built[a] === v ? "ring-white" : "ring-transparent"}`}>
                    <FrameArt f={{ colour: a === "colour" ? v : built.colour, size: a === "size" ? v : built.size, turn: a === "turn" ? v : built.turn, place: a === "place" ? v : built.place }} px={44} />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-center">
          <StageButton kind="primary" onClick={submit}>
            Submit
          </StageButton>
        </div>
      </div>
    </GameStage>
  );
}

/* ------------------------------------------------------------------ Token search */

type Face = "closed" | "empty" | "token" | "had" | "wrong";

/** Find every hidden token. Each box holds a token once, so opening a box that already held one costs a life. */
export function TokenSearch({ seed, onFinish }: GameProps) {
  const [level, setLevel] = useState(0);
  const order = useMemo(() => tokenOrder(seed, level), [seed, level]);
  const [found, setFound] = useState(0);
  const [faces, setFaces] = useState<Face[]>(() => tokenOrder(seed, 0).map(() => "closed"));
  const [lives, setLives] = useState<number>(TOKEN_LIVES);
  const [note, setNote] = useState("");
  const stats = useRef({ levels: 0, tokens: 0, wasted: 0, repeats: 0 });

  function end(reachedAll: boolean) {
    const s = stats.current;
    onFinish({
      headline: reachedAll ? "Every token found" : `${s.levels} level${s.levels === 1 ? "" : "s"} cleared`,
      stats: [
        { label: "Levels cleared", value: `${s.levels} of ${TOKEN_LEVELS.length}` },
        { label: "Tokens found", value: String(s.tokens) },
        { label: "Empty boxes opened", value: String(s.wasted) },
        { label: "Boxes opened again (lost a life)", value: String(s.repeats) },
      ],
      reading: [s.repeats === 0 ? "You never opened a box twice: strong spatial memory." : "Opening a box that already held a token costs a life. Keep a mental list of the boxes you have already used.", s.wasted > s.tokens ? "You opened many empty boxes: a fixed order of search wastes fewer opens than a random one." : "Efficient searching: few empty boxes opened."],
    });
  }

  function open(box: number) {
    if (faces[box] !== "closed" && faces[box] !== "empty") return;
    const res = searchResult(order, found, box);
    const next = [...faces];
    if (res === "token") {
      next[box] = "had";
      stats.current.tokens++;
      const nf = found + 1;
      if (nf >= order.length) {
        stats.current.levels++;
        if (level + 1 >= TOKEN_LEVELS.length) return end(true);
        const nl = level + 1;
        setLevel(nl);
        setFound(0);
        setFaces(tokenOrder(seed, nl).map(() => "closed"));
        setNote(`Level ${level + 1} cleared.`);
        return;
      }
      setFound(nf);
      setNote("Token found. Another is hidden in a box that has not held one.");
    } else if (res === "empty") {
      next[box] = "empty";
      stats.current.wasted++;
      setNote("Empty.");
    } else {
      stats.current.repeats++;
      const l = lives - 1;
      setLives(l);
      next[box] = "wrong";
      setNote("That box already held a token. Lost a life.");
      if (l <= 0) return end(false);
    }
    setFaces(next);
  }

  const cols = Math.ceil(Math.sqrt(order.length));
  return (
    <GameStage title="Token search" left={`Level ${level + 1} of ${TOKEN_LEVELS.length}`} right={`Lives ${"♥".repeat(lives)}${"♡".repeat(TOKEN_LIVES - lives)}`} progress={level / TOKEN_LEVELS.length} status={note || "Open boxes to find the token. Once a box has held one, never open it again."}>
      <div className="mx-auto grid max-w-xs gap-3" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {faces.map((f, b) => (
          <button key={b} type="button" onClick={() => open(b)} aria-label={`Box ${b + 1}: ${f === "closed" ? "closed" : f === "had" ? "had a token" : f === "empty" ? "empty" : "opened twice"}`} className={`aspect-square rounded-xl text-2xl font-bold ring-2 ${f === "had" ? "bg-teal-500/30 text-teal-200 ring-teal-300" : f === "empty" ? "bg-white/5 text-white/40 ring-white/20" : f === "wrong" ? "bg-rose-500/30 ring-rose-300" : "bg-white/15 ring-white/30 hover:bg-white/25"}`}>
            {f === "had" ? "●" : f === "empty" ? "·" : f === "wrong" ? "✕" : ""}
          </button>
        ))}
      </div>
    </GameStage>
  );
}

/* ------------------------------------------------------------------ Balance */

const BALANCE_ROUNDS = 6;
const GLYPH: Record<Weight, string> = { circle: "●", square: "■", triangle: "▲" };
const GLYPH_COLOUR: Record<Weight, string> = { circle: "#38bdf8", square: "#fbbf24", triangle: "#f472b6" };

function PanView({ pan, label }: { pan: Pan; label?: string }) {
  const items = WEIGHTS.flatMap((w) => Array.from({ length: pan[w] }, (_, k) => ({ w, k })));
  return (
    <div className="min-h-12 min-w-24 rounded-lg bg-white/10 p-2 text-center ring-1 ring-white/20" aria-label={label}>
      {items.length ? items.map(({ w, k }) => (
        <span key={`${w}${k}`} className="mx-0.5 text-2xl" style={{ color: GLYPH_COLOUR[w] }} aria-label={w}>
          {GLYPH[w]}
        </span>
      )) : <span className="text-white/40">empty</span>}
    </div>
  );
}

/** Work out what each shape weighs from the balanced scales, then balance the last scale. */
export function Balance({ seed, onFinish }: GameProps) {
  const [n, setN] = useState(0);
  const round = useMemo(() => balanceRound(seed + n * 29, n), [seed, n]);
  const [right, setRight] = useState<Pan>({ circle: 0, square: 0, triangle: 0 });
  const [note, setNote] = useState("");
  const stats = useRef({ firstTry: 0, tries: 0 });
  const triesHere = useRef(0);

  function check() {
    triesHere.current++;
    stats.current.tries++;
    if (balanced(round, right)) {
      if (triesHere.current === 1) stats.current.firstTry++;
      if (n + 1 >= BALANCE_ROUNDS) {
        onFinish({
          headline: `${stats.current.firstTry} of ${BALANCE_ROUNDS} balanced first time`,
          stats: [
            { label: "Balanced first time", value: `${stats.current.firstTry} of ${BALANCE_ROUNDS}` },
            { label: "Attempts in all", value: String(stats.current.tries) },
          ],
          reading: [stats.current.firstTry >= 4 ? "You worked the weights out and applied them: a clear, systematic approach." : "Start from the simplest scale: one shape against a number of circles. Then use that to read the next.", "Circles weigh the least in every round. Work everything out in circles."],
        });
        return;
      }
      setN(n + 1);
      setRight({ circle: 0, square: 0, triangle: 0 });
      triesHere.current = 0;
      setNote("Balanced.");
    } else setNote("The scale does not balance.");
  }
  const bump = (w: Weight, d: number) => setRight({ ...right, [w]: Math.max(0, Math.min(8, right[w] + d)) });

  return (
    <GameStage title="Balance" left={`Scale ${n + 1} of ${BALANCE_ROUNDS}`} progress={n / BALANCE_ROUNDS} status={note || "The two reference scales balance. Use them to work out what each shape weighs."}>
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          {round.references.map((ref, k) => (
            <div key={k} className="flex items-center justify-center gap-2 rounded-xl bg-white/5 p-3">
              <PanView pan={ref.left} label="Left pan" />
              <span className="text-lg font-bold text-white/70">=</span>
              <PanView pan={ref.right} label="Right pan" />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-center gap-2 rounded-xl bg-white/10 p-3">
          <PanView pan={round.left} label="Left pan to match" />
          <span className="text-lg font-bold">=</span>
          <PanView pan={right} label="Your right pan" />
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {WEIGHTS.map((w) => (
            <div key={w} className="flex items-center gap-1 rounded-xl bg-white/10 px-2 py-1">
              <button type="button" onClick={() => bump(w, -1)} aria-label={`Remove a ${w}`} className="h-9 w-9 rounded-lg text-xl hover:bg-white/20">
                −
              </button>
              <span className="w-8 text-center text-2xl" style={{ color: GLYPH_COLOUR[w] }} aria-label={w}>
                {GLYPH[w]}
              </span>
              <button type="button" onClick={() => bump(w, 1)} aria-label={`Add a ${w}`} className="h-9 w-9 rounded-lg text-xl hover:bg-white/20">
                +
              </button>
            </div>
          ))}
        </div>
        <div className="flex justify-center">
          <StageButton kind="primary" onClick={check}>
            Check balance
          </StageButton>
        </div>
      </div>
    </GameStage>
  );
}
