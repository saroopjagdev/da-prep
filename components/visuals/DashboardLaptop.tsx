"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import Logo from "@/components/Logo";
import { progress, useInView, useReducedMotion, useSceneClock } from "./hooks";

/**
 * The landing page's product preview: a laptop showing the dashboard while a "camera" zooms to parts of it and a cursor clicks
 * through (practise while you wait, an online test arriving, tracking an employer, a mock result, a streak). Everything is made
 * up and drawn at a fixed 1000 x 625 size, then scaled to fit. It is decorative, so it is hidden from assistive technology.
 */
const W = 1000;
const H = 625;
const TOTAL = 21000;
const DONE = 20000; // what reduced motion shows: the overview, with the story finished

type Cam = { t: number; cx: number; cy: number; s: number };
const OVERVIEW = { cx: W / 2, cy: H / 2, s: 1 };
const NEXT = { cx: 319, cy: 176, s: 1.7 };
const APPS = { cx: 319, cy: 357, s: 1.7 };
const OPEN = { cx: 319, cy: 536, s: 1.7 };
const PRACTISE = { cx: 805, cy: 226, s: 1.9 };
const STREAK = { cx: 880, cy: 80, s: 2.3 };
const CAMERA: Cam[] = [
  { t: 0, ...OVERVIEW },
  { t: 1200, ...OVERVIEW },
  { t: 2400, ...NEXT },
  { t: 6300, ...NEXT },
  { t: 7500, ...APPS },
  { t: 9300, ...APPS },
  { t: 10500, ...OPEN },
  { t: 11800, ...OPEN },
  { t: 12800, ...APPS },
  { t: 13200, ...APPS },
  { t: 14400, ...PRACTISE },
  { t: 16500, ...PRACTISE },
  { t: 17500, ...STREAK },
  { t: 17900, ...STREAK },
  { t: 19000, ...OVERVIEW },
  { t: TOTAL, ...OVERVIEW },
];

type Pt = { t: number; x: number; y: number; a: number };
const CURSOR: Pt[] = [
  { t: 0, x: 420, y: 330, a: 0 },
  { t: 2500, x: 420, y: 330, a: 0 },
  { t: 2700, x: 400, y: 300, a: 1 },
  { t: 3350, x: 122, y: 226, a: 1 },
  { t: 3800, x: 130, y: 236, a: 1 },
  { t: 4000, x: 130, y: 236, a: 0 },
  { t: 10500, x: 440, y: 470, a: 0 },
  { t: 10700, x: 440, y: 500, a: 1 },
  { t: 11250, x: 556, y: 520, a: 1 },
  { t: 11700, x: 566, y: 528, a: 1 },
  { t: 11900, x: 566, y: 528, a: 0 },
  { t: 13900, x: 700, y: 330, a: 0 },
  { t: 14000, x: 700, y: 240, a: 1 },
  { t: 14550, x: 770, y: 170, a: 1 },
  { t: 15100, x: 790, y: 190, a: 1 },
  { t: 15300, x: 790, y: 190, a: 0 },
  { t: TOTAL, x: 790, y: 190, a: 0 },
];
const CLICKS = [3400, 11300, 14600];

const ease = (p: number) => p * p * (3 - 2 * p);
function between<T extends { t: number }>(keys: T[], ms: number, pick: (k: T) => number[]) {
  let i = 0;
  while (i < keys.length - 2 && ms > keys[i + 1].t) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const p = ease(Math.min(1, Math.max(0, (ms - a.t) / Math.max(1, b.t - a.t))));
  return pick(a).map((v, k) => v + (pick(b)[k] - v) * p);
}

function Chip({ children, tone = "brand", className = "" }: { children: React.ReactNode; tone?: "brand" | "sun" | "mint" | "muted"; className?: string }) {
  const tones = { brand: "bg-brand-50 text-brand-700", sun: "bg-sun-50 text-sun-600", mint: "bg-mint-50 text-mint-600", muted: "bg-soft text-muted" };
  return <span className={`inline-block rounded-full px-3 py-1 text-[11px] font-bold transition-all duration-300 ${tones[tone]} ${className}`}>{children}</span>;
}

function Card({ style, children, className = "" }: { style: React.CSSProperties; children: React.ReactNode; className?: string }) {
  return (
    <div className={`absolute rounded-2xl border border-line bg-white ${className}`} style={style}>
      {children}
    </div>
  );
}

export default function DashboardLaptop() {
  const ref = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reduced = useReducedMotion();
  const clock = useSceneClock(TOTAL, inView && !reduced, 33);
  const ms = reduced ? DONE : clock;

  // Fit the fixed-size dashboard to whatever width the screen has.
  const [fit, setFit] = useState(0.6);
  useEffect(() => {
    const el = screenRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setFit(el.clientWidth / W));
    ro.observe(el);
    setFit(el.clientWidth / W);
    return () => ro.disconnect();
  }, []);

  // Camera
  const [cx, cy, s] = reduced ? [OVERVIEW.cx, OVERVIEW.cy, 1] : between(CAMERA, ms, (k) => [k.cx, k.cy, k.s]);
  const x = Math.min(W - W / s, Math.max(0, cx - W / s / 2));
  const y = Math.min(H - H / s, Math.max(0, cy - H / s / 2));

  // Cursor
  const [curX, curY, curA] = reduced ? [0, 0, 0] : between(CURSOR, ms, (k) => [k.x, k.y, k.a]);
  const click = CLICKS.map((t) => (ms - t) / 520).find((p) => p >= 0 && p <= 1);

  // Story state, all derived from the clock
  const pressing = ms >= 3350 && ms < 3560;
  const practice = progress(ms, 3600, 4000) - progress(ms, 6000, 6400);
  const picked = ms >= 4800;
  const correct = ms >= 5500;
  const testIn = ms >= 7300;
  const toast = progress(ms, 7300, 7700) - progress(ms, 9000, 9400);
  const tracking = ms >= 11300;
  const newRow = progress(ms, 12300, 12800);
  const mock = progress(ms, 14300, 14700) - progress(ms, 16200, 16500);
  const ring = progress(ms, 14500, 15400);
  const streak = ms >= 17000;
  const secs = 161 - Math.floor(Math.max(0, ms - 3600) / 700);

  const done = reduced;
  const showTest = done || testIn;
  const showTracking = done || tracking;
  const rowIn = done ? 1 : newRow;
  const showStreak = done || streak;

  return (
    <div ref={ref} aria-hidden className="mx-auto w-full max-w-[920px]">
      {/* Laptop */}
      <div className="rounded-t-[22px] bg-[#1c2326] p-[9px] pb-[11px] shadow-[0_40px_80px_-30px_rgba(19,51,77,0.55)] ring-1 ring-black/10 sm:p-[12px] sm:pb-[14px]">
        <div className="mx-auto mb-[5px] h-[5px] w-[5px] rounded-full bg-[#3b4750] sm:mb-[7px]" />
        <div ref={screenRef} className="relative overflow-hidden rounded-md bg-white" style={{ aspectRatio: `${W} / ${H}` }}>
          <div
            className="absolute left-0 top-0 origin-top-left bg-white"
            style={{ width: W, height: H, transform: `scale(${fit * s}) translate(${-x}px, ${-y}px)`, willChange: "transform" }}
          >
            {/* App bar */}
            <div className="absolute left-0 top-0 flex h-11 w-full items-center justify-between border-b border-line px-6">
              <Logo className="h-9 w-auto" />
              <div className="flex items-center gap-4 text-[12px] font-semibold text-ink/80">
                <span className="rounded-lg border-2 border-brand-600 px-3 py-1 text-brand-700">Dashboard</span>
                <span>Tracker</span>
                <span>Employers</span>
                <span>Practise</span>
                <span>Learn</span>
                <span>Pricing</span>
              </div>
              <span className="text-[12px] font-semibold">Account</span>
            </div>

            <div className="absolute left-6 top-[58px]">
              <p className="text-[22px] font-bold leading-tight tracking-tight">Your next steps</p>
              <p className="text-[12px] text-muted">
                Finance and accountancy · <span className="underline">change</span>
              </p>
            </div>
            <div className="absolute right-6 top-[66px] flex items-center gap-2 text-[12px] font-semibold text-muted">
              <Icon name="flame" className={`h-4 w-4 transition-colors duration-500 ${showStreak ? "text-pop-500" : ""}`} />
              <span className={showStreak ? "text-ink" : ""}>{showStreak ? "1 day streak" : "No streak yet"}</span>
            </div>

            {/* Your next step */}
            <Card style={{ left: 24, top: 100, width: 590, height: 152 }} className="!border-navy !bg-navy text-white">
              <div className="px-5 py-[14px]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-white/70">Your next step</p>
                <p className="mt-0.5 text-[20px] font-bold leading-tight">Applied to Barclays</p>
                <p className="mt-1 max-w-[470px] text-[12px] leading-snug text-white/80">Replies can take weeks. Use the wait: a practice test now means you are ready if the online tests arrive.</p>
                <span
                  className={`mt-2 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-1.5 text-[12px] font-bold text-navy transition-transform duration-150 ${pressing ? "scale-95" : "scale-100"}`}
                >
                  Practise while you wait <Icon name="arrow" className="h-3.5 w-3.5" />
                </span>
              </div>
            </Card>

            {/* Your applications */}
            <Card style={{ left: 24, top: 264, width: 590, height: 198 }}>
              <div className="flex items-center justify-between px-5 pt-4">
                <p className="text-[14px] font-bold">Your applications</p>
                <p className="text-[12px] font-semibold text-brand-700 underline">Open my tracker</p>
              </div>
              <ul className="mt-1 px-5">
                {[
                  ["Barclays", "2027 Business Banking Degree Apprenticeship Programme", "Applied"],
                  ["Goldman Sachs", "FICC and Equities Degree Apprenticeship", "Applied"],
                  ["HSBC UK", "Degree Apprenticeship: Commercial Banking (CMB)", showTest ? "Online test" : "Applied"],
                ].map(([n, r, st], i) => (
                  <li key={n} className="flex h-10 items-center justify-between border-b border-line last:border-b-0" style={{ opacity: 1 }}>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold leading-tight">{n}</p>
                      <p className="truncate text-[11px] text-muted">{r}</p>
                    </div>
                    <Chip tone={st === "Online test" ? "sun" : "brand"} className={i === 2 && showTest && !done && ms < 8300 ? "scale-110" : ""}>
                      {st}
                    </Chip>
                  </li>
                ))}
                <li className="flex h-10 items-center justify-between" style={{ opacity: rowIn, transform: `translateY(${(1 - rowIn) * 8}px)` }}>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold leading-tight">Amazon UK</p>
                    <p className="truncate text-[11px] text-muted">Degree Apprenticeship: Software Engineering</p>
                  </div>
                  <Chip tone="mint">Tracking</Chip>
                </li>
              </ul>
              <div
                className="absolute right-4 top-[38px] z-10 flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 text-[11px] font-bold shadow-[0_14px_30px_-14px_rgba(19,51,77,0.5)]"
                style={{ opacity: done ? 0 : toast, transform: `translateY(${(1 - toast) * -10}px)` }}
              >
                <span className="grid h-6 w-6 place-items-center rounded-md bg-brand-600 text-white">
                  <Icon name="bookmark" className="h-3.5 w-3.5" />
                </span>
                HSBC UK: online test invited
              </div>
            </Card>

            {/* Open for applications */}
            <Card style={{ left: 24, top: 472, width: 590, height: 128 }}>
              <div className="flex items-center justify-between px-5 pt-4">
                <p className="text-[14px] font-bold">Open for applications</p>
                <p className="text-[12px] font-semibold text-brand-700 underline">See all</p>
              </div>
              <ul className="mt-1 px-5">
                {[
                  ["Amazon UK", "Rolling: closes when full"],
                  ["EY UK", "Rolling: closes when full"],
                ].map(([n, r], i) => (
                  <li key={n} className="flex h-[38px] items-center justify-between border-b border-line last:border-b-0">
                    <div>
                      <p className="text-[13px] font-bold leading-tight">{n}</p>
                      <p className="text-[11px] text-muted">{r}</p>
                    </div>
                    <span
                      className={`rounded-lg border px-3 py-1 text-[11px] font-bold transition-all duration-300 ${
                        i === 0 && showTracking ? "border-brand-600 bg-brand-600 text-white" : "border-line-strong bg-white text-brand-700"
                      }`}
                    >
                      {i === 0 && showTracking ? "✓ Tracking" : "Track"}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>

            {/* Practise */}
            <Card style={{ left: 634, top: 100, width: 342, height: 252 }}>
              <p className="px-5 pt-4 text-[14px] font-bold">Practise</p>
              <ul className="mt-1 px-5">
                {[
                  ["chat", "Mock interview", "Last result 23% of behaviours shown"],
                  ["test", "Practice tests", "Reasoning and judgement, every answer explained"],
                  ["pencil", "CV and statements", "Marked against published behaviours"],
                  ["compass", "Practice games", "Short tasks like the ones some employers use"],
                  ["board", "Firm mock processes", "Every stage of an employer's process"],
                ].map(([ic, n, d], i) => (
                  <li key={n} className={`flex h-[42px] items-center gap-3 border-b border-line last:border-b-0 transition-colors duration-300 ${i === 0 && ms > 14300 && ms < 16400 ? "bg-brand-50" : ""}`}>
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700">
                      <Icon name={ic as "chat"} className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12px] font-bold leading-tight">{n}</p>
                      <p className="truncate text-[10px] text-muted">{d}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>

            <Card style={{ left: 634, top: 364, width: 342, height: 96 }} className="flex items-center justify-between gap-3 px-5">
              <p className="text-[12px] leading-snug">
                <strong>Pro is on.</strong> Unlimited practice and mock interviews, every firm mock process.
              </p>
              <span className="whitespace-nowrap text-[12px] font-bold text-brand-700 underline">Manage</span>
            </Card>

            <Card style={{ left: 634, top: 472, width: 342, height: 128 }} className="!border-brand-100 !bg-brand-50 p-5">
              <p className="text-[14px] font-bold leading-tight">Applying with a friend? Bring them in</p>
              <p className="mt-1 text-[11px] leading-snug text-muted">Their first month of Pro is 50% off, and when they subscribe you get a month of Pro free.</p>
            </Card>

            {/* Practice test pop-up */}
            <div className="absolute inset-0 z-20" style={{ opacity: done ? 0 : practice, pointerEvents: "none", background: `rgba(19,51,77,${0.35 * practice})` }}>
              <div
                className="absolute rounded-2xl border border-line bg-white p-5 shadow-[0_30px_60px_-24px_rgba(19,51,77,0.6)]"
                style={{ left: 114, top: 96, width: 410, transform: `translateY(${(1 - practice) * 16}px) scale(${0.96 + practice * 0.04})` }}
              >
                <div className="flex items-center justify-between text-[11px] font-semibold text-muted">
                  <span>Numerical reasoning · Question 1 of 10</span>
                  <span className="rounded-md bg-soft px-2 py-0.5 font-mono text-ink">{`0${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`}</span>
                </div>
                <p className="mt-3 text-[14px] font-bold leading-snug">Revenue rose from £240k to £288k. What was the percentage increase?</p>
                <div className="mt-3 grid grid-cols-4 gap-2 text-[12px] font-bold">
                  {["15%", "20%", "25%", "48%"].map((o, i) => (
                    <span
                      key={o}
                      className={`rounded-lg border px-2 py-1.5 text-center transition-all duration-300 ${
                        i === 1 && correct ? "border-mint-600 bg-mint-50 text-mint-600" : i === 1 && picked ? "border-brand-600 bg-brand-50 text-brand-700" : "border-line bg-white"
                      }`}
                    >
                      {o}
                      {i === 1 && correct ? " ✓" : ""}
                    </span>
                  ))}
                </div>
                <p className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-[11px] text-brand-700" style={{ opacity: correct ? 1 : 0, transition: "opacity 300ms" }}>
                  <strong>Working:</strong> £48k ÷ £240k = <strong>20%</strong>
                </p>
              </div>
            </div>

            {/* Mock interview result pop-up */}
            <div className="absolute inset-0 z-20" style={{ opacity: done ? 0 : mock, pointerEvents: "none", background: `rgba(19,51,77,${0.3 * mock})` }}>
              <div
                className="absolute flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-[0_30px_60px_-24px_rgba(19,51,77,0.6)]"
                style={{ left: 620, top: 120, width: 360, transform: `translateY(${(1 - mock) * 16}px) scale(${0.96 + mock * 0.04})` }}
              >
                <div className="relative h-[88px] w-[88px] shrink-0">
                  <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                    <circle cx="50" cy="50" r="38" fill="none" stroke="#dde3e3" strokeWidth="9" />
                    <circle cx="50" cy="50" r="38" fill="none" stroke="#007e82" strokeWidth="9" strokeLinecap="round" strokeDasharray={2 * Math.PI * 38} strokeDashoffset={2 * Math.PI * 38 * (1 - (72 * ring) / 100)} />
                  </svg>
                  <div className="absolute inset-0 grid place-items-center text-center">
                    <div>
                      <p className="text-[20px] font-bold leading-none">{Math.round(72 * ring)}%</p>
                      <p className="text-[8px] font-bold uppercase tracking-wide text-muted">of behaviours</p>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-[12px] font-bold">Mock interview · Motivation</p>
                  <div className="flex flex-wrap gap-1 text-[10px] font-bold">
                    <span className="rounded-md bg-mint-50 px-1.5 py-0.5 text-mint-600">✓ Situation</span>
                    <span className="rounded-md bg-mint-50 px-1.5 py-0.5 text-mint-600">✓ Action</span>
                    <span className="rounded-md bg-coral-50 px-1.5 py-0.5 text-coral-600">✗ Result</span>
                  </div>
                  <p className="text-[10px] leading-snug text-muted">Add a number: how did you measure &quot;early&quot;?</p>
                </div>
              </div>
            </div>

            {/* Cursor and click ripple */}
            {!reduced && (
              <div className="pointer-events-none absolute left-0 top-0 z-30" style={{ transform: `translate(${curX}px, ${curY}px)`, opacity: curA }}>
                {click !== undefined && (
                  <span
                    className="absolute -left-4 -top-4 block h-8 w-8 rounded-full border-2 border-brand-600"
                    style={{ opacity: 1 - click, transform: `scale(${0.4 + click * 1.2})` }}
                  />
                )}
                <svg width={22 / s} height={24 / s} viewBox="0 0 20 22" fill="none" style={{ transformOrigin: "0 0" }}>
                  <path d="M2 2 L2 17 L6.2 13.2 L9.4 20 L12.2 18.8 L9.1 12.2 L15 12 Z" fill="#13334d" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
                </svg>
              </div>
            )}
          </div>
        </div>
      </div>
      {/* Base */}
      <div className="relative mx-auto h-[10px] w-[108%] -translate-x-[4%] rounded-b-[18px] bg-gradient-to-b from-[#d4d9db] to-[#aeb6b9] shadow-[0_18px_30px_-14px_rgba(19,51,77,0.5)] sm:h-[13px]">
        <div className="absolute left-1/2 top-0 h-[4px] w-[16%] -translate-x-1/2 rounded-b-md bg-[#98a1a4]" />
      </div>
    </div>
  );
}
