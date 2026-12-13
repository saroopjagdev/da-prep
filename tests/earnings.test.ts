import { describe, expect, it } from "vitest";
import { LOAN, gbp, takeHome, tuitionBorrowed } from "@/lib/earnings";

describe("take-home pay", () => {
  it("matches the guide's worked example: £24,000 leaves about £20,800", () => {
    const t = takeHome(24_000);
    expect(t.tax).toBe(2286);
    expect(t.ni).toBe(913.28);
    expect(t.net).toBe(20_800.72);
  });

  it("pays no tax or National Insurance on very low pay", () => {
    expect(takeHome(10_000)).toMatchObject({ tax: 0, ni: 0, net: 10_000 });
  });

  it("charges higher-rate tax above the basic-rate limit and 2% NI above the upper limit", () => {
    const t = takeHome(60_000);
    expect(t.tax).toBe(round((50_270 - 12_570) * 0.2 + (60_000 - 50_270) * 0.4));
    expect(t.ni).toBe(round((967 * 52 - 242 * 52) * 0.08 + (60_000 - 967 * 52) * 0.02));
  });

  it("always takes home less than the gross, and more for a higher salary", () => {
    let last = 0;
    for (let s = 12_000; s <= 50_000; s += 2_000) {
      const t = takeHome(s);
      expect(t.net).toBeLessThanOrEqual(s);
      expect(t.net).toBeGreaterThan(last);
      last = t.net;
    }
  });
});

describe("loan figures", () => {
  it("multiplies the GOV.UK tuition loan by the years", () => {
    expect(LOAN.tuitionPerYear).toBe(9_790);
    expect(tuitionBorrowed(3)).toBe(29_370);
  });

  it("formats pounds", () => {
    expect(gbp(20_800.72)).toBe("£20,801");
  });
});

const round = (n: number) => Math.round(n * 100) / 100;
