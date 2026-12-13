import { describe, expect, it } from "vitest";
import { WINDOWS } from "@/lib/opportunities";
import { timingStats } from "@/lib/timing-stats";

describe("timing stats", () => {
  const t = timingStats();

  it("count only windows with a full opening date", () => {
    const full = WINDOWS.filter((w) => w.opens && /^\d{4}-\d{2}-\d{2}$/.test(w.opens));
    expect(t.dated).toBe(full.length);
    expect(t.byMonth.reduce((n, m) => n + m.n, 0)).toBe(t.dated);
  });

  it("list months earliest first, as YYYY-MM", () => {
    const months = t.byMonth.map((m) => m.month);
    expect(months.every((m) => /^\d{4}-\d{2}$/.test(m))).toBe(true);
    expect([...months].sort()).toEqual(months);
  });

  it("keep the window lengths consistent", () => {
    expect(t.rolling).toBeLessThanOrEqual(t.dated);
    expect(t.fixed).toBeLessThanOrEqual(t.dated);
    if (t.fixed > 0) {
      expect(t.shortest!).toBeLessThanOrEqual(t.medianDays!);
      expect(t.medianDays!).toBeLessThanOrEqual(t.longest!);
      expect(t.shortest!).toBeGreaterThanOrEqual(0);
    } else {
      expect(t.medianDays).toBeNull();
    }
  });
});
