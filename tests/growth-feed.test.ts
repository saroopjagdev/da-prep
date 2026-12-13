import { describe, expect, it } from "vitest";
import { buildFeed, feedEvents, fold, isSectorParam } from "@/lib/calendar-feed";
import { WINDOWS, opportunityRows } from "@/lib/opportunities";
import { cardFor } from "@/lib/share-card";

const today = new Date("2026-12-13T10:00:00Z");

describe("the calendar feed", () => {
  const ics = buildFeed(today);

  it("is a valid calendar with CRLF lines and no line over 75 bytes", () => {
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    for (const line of ics.split("\r\n")) expect(Buffer.byteLength(line), line).toBeLessThanOrEqual(75);
    expect((ics.match(/BEGIN:VEVENT/g) ?? []).length).toBe((ics.match(/END:VEVENT/g) ?? []).length);
  });

  it("has only full dates, one stable UID each, and drops anything over a week old", () => {
    const events = feedEvents(today);
    expect(events.length).toBeGreaterThan(0);
    const earliest = "2026-12-06";
    for (const e of events) {
      expect(e.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (e.summary.startsWith("Closes")) expect(e.date >= earliest).toBe(true);
      else expect(e.date >= "2026-12-13").toBe(true);
    }
    expect(new Set(events.map((e) => e.uid)).size).toBe(events.length);
    expect(buildFeed(today)).toBe(ics);
  });

  it("leaves out months and labels, because they are not days", () => {
    const monthOnly = WINDOWS.filter((w) => w.opens && /^\d{4}-\d{2}$/.test(w.opens));
    const text = feedEvents(today).map((e) => e.date).join();
    for (const w of monthOnly) expect(text).not.toContain(w.opens! + ",");
    for (const e of feedEvents(today)) expect(e.date).toHaveLength(10);
  });

  it("narrows to one sector, and only knows real sectors", () => {
    expect(feedEvents(today, "finance").length).toBeLessThanOrEqual(feedEvents(today).length);
    expect(isSectorParam("finance")).toBe(true);
    expect(isSectorParam("nonsense")).toBe(false);
  });

  it("folds long lines by bytes and keeps accents whole", () => {
    const parts = fold(`SUMMARY:${"é".repeat(60)}`);
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(Buffer.byteLength(p)).toBeLessThanOrEqual(75);
    expect(parts.map((p, i) => (i ? p.slice(1) : p)).join("")).toBe(`SUMMARY:${"é".repeat(60)}`);
  });
});

describe("the share card", () => {
  const open = opportunityRows(today).find((r) => r.pageSlug && r.status === "open" && r.closesIso && r.closesIso >= "2026-12-14")!;

  it("counts the days to a closing date", () => {
    expect(open).toBeTruthy();
    const card = cardFor(open.pageSlug!, today)!;
    expect(card.tone).toBe("open");
    expect(card.headline).toMatch(/^Closes (in \d+ days|tomorrow|today)$/);
  });

  it("says it has closed once the date has passed, and says nothing false for an unknown employer", () => {
    const after = new Date(Date.parse(`${open.closesIso}T23:59:59Z`) + 2 * 86_400_000);
    expect(cardFor(open.pageSlug!, after)!.tone).toBe("closed");
    expect(cardFor("no-such-employer", today)).toBeNull();
  });
});
