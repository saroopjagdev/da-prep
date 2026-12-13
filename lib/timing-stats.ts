// When employers open and how long they stay open, counted from the tracker's confirmed dates (lib/opportunities.ts).
// Only full dates count: a window with a month or a label is left out of the counts, never guessed.

import { WINDOWS } from "@/lib/opportunities";

const FULL = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86_400_000;

export type TimingStats = {
  /** Windows with a full opening date. */
  dated: number;
  /** Of the dated windows, how many open in each month ("2026-09"), earliest first. */
  byMonth: { month: string; n: number }[];
  /** Dated windows marked as closing once places are filled. */
  rolling: number;
  /** Windows with both a full opening and closing date. */
  fixed: number;
  /** Median days between opening and closing across the fixed windows, or null when there are none. */
  medianDays: number | null;
  shortest: number | null;
  longest: number | null;
};

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  if (!s.length) return null;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};

export function timingStats(): TimingStats {
  const dated = WINDOWS.filter((w) => w.opens && FULL.test(w.opens));
  const months = new Map<string, number>();
  for (const w of dated) months.set(w.opens!.slice(0, 7), (months.get(w.opens!.slice(0, 7)) ?? 0) + 1);
  const lengths = dated
    .filter((w) => w.closes && FULL.test(w.closes) && !w.rolling)
    .map((w) => Math.round((Date.parse(w.closes!) - Date.parse(w.opens!)) / DAY))
    .filter((d) => d >= 0);
  return {
    dated: dated.length,
    byMonth: [...months].sort(([a], [b]) => a.localeCompare(b)).map(([month, n]) => ({ month, n })),
    rolling: dated.filter((w) => w.rolling).length,
    fixed: lengths.length,
    medianDays: median(lengths),
    shortest: lengths.length ? Math.min(...lengths) : null,
    longest: lengths.length ? Math.max(...lengths) : null,
  };
}
