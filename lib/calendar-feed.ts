// A subscribable calendar of degree apprenticeship opening and closing dates, built from the same dates as the tracker.
// Pure: the route in app/calendar.ics/route.ts only calls this and sets headers. Only full dates become events; a month
// ("Feb 2027") or a label ("varies by role") is not a day, so it is left out rather than guessed.

import { normName } from "@/lib/listings";
import { WINDOWS, opportunityRows, type WindowEntry } from "@/lib/opportunities";
import { SECTOR_IDS, type SectorId } from "@/lib/sectors";
import { SITE_URL } from "@/lib/site";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86_400_000;
/** A closing date stays in the feed this long after it passes, so a subscriber still sees what just closed. */
const KEEP_PAST_DAYS = 7;

export const isSectorParam = (v: unknown): v is SectorId => typeof v === "string" && (SECTOR_IDS as readonly string[]).includes(v);

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const compact = (iso: string) => iso.replace(/-/g, "");
const nextDay = (iso: string) => new Date(Date.parse(`${iso}T00:00:00Z`) + DAY).toISOString().slice(0, 10).replace(/-/g, "");

/** Lines longer than 75 bytes are folded onto continuation lines that start with a space (RFC 5545), counting bytes, not letters. */
export function fold(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const n = Buffer.byteLength(ch);
    if (bytes + n > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = "";
      bytes = 0;
    }
    cur += ch;
    bytes += n;
  }
  out.push(cur);
  return out.map((l, i) => (i ? ` ${l}` : l));
}

export type FeedEvent = { uid: string; date: string; summary: string; description: string; url: string; alarm: string };

/** The dated events to show on `today`, soonest first. `sector` keeps only employers in that sector. */
export function feedEvents(today = new Date(), sector?: SectorId): FeedEvent[] {
  const earliest = new Date(today.getTime() - KEEP_PAST_DAYS * DAY).toISOString().slice(0, 10);
  const todayIso = today.toISOString().slice(0, 10);
  const events: FeedEvent[] = [];
  for (const r of opportunityRows(today)) {
    if (sector && !r.sectors.includes(sector)) continue;
    const w: WindowEntry | undefined = WINDOWS.find((x) => (x.slug && x.slug === r.slug) || (x.name && normName(x.name) === normName(r.name)));
    if (!w) continue;
    const key = r.slug ?? normName(r.name).replace(/\s+/g, "-");
    const url = `${SITE_URL}${r.pageSlug ? `/employers/${r.pageSlug}` : "/opportunities"}`;
    const programme = r.programmes[0] ? `${r.programmes[0]}\n` : "";
    const tail = `Dates change and employers can close early, so check ${r.name}'s own page before you apply.\nMore on Level6: ${url}`;
    if (w.closes && ISO.test(w.closes) && w.closes >= earliest) {
      events.push({
        uid: `closes-${key}-${w.closes}@level6.uk`,
        date: w.closes,
        summary: `Closes: ${r.name}`,
        description: `${programme}${w.rolling ? "Applications are reviewed as they arrive and close when places are full, so apply early.\n" : ""}${tail}`,
        url,
        alarm: "-P3D",
      });
    }
    if (w.opens && ISO.test(w.opens) && w.opens >= todayIso) {
      events.push({ uid: `opens-${key}-${w.opens}@level6.uk`, date: w.opens, summary: `Opens: ${r.name}`, description: `${programme}${tail}`, url, alarm: "PT9H" });
    }
  }
  return events.sort((a, b) => a.date.localeCompare(b.date) || a.summary.localeCompare(b.summary));
}

export function buildFeed(today = new Date(), sector?: SectorId): string {
  const stamp = `${today.toISOString().slice(0, 10).replace(/-/g, "")}T000000Z`;
  const name = sector ? `Level6 degree apprenticeship dates (${sector})` : "Level6 degree apprenticeship dates";
  const head = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Level6//Degree apprenticeship dates//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${esc(name)}`,
    "X-WR-CALDESC:Opening and closing dates for UK degree apprenticeships. Updated daily by Level6.",
    "REFRESH-INTERVAL;VALUE=DURATION:PT12H",
    "X-PUBLISHED-TTL:PT12H",
  ];
  const body = feedEvents(today, sector).flatMap((e) => [
    "BEGIN:VEVENT",
    `UID:${e.uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact(e.date)}`,
    `DTEND;VALUE=DATE:${nextDay(e.date)}`,
    `SUMMARY:${esc(e.summary)}`,
    `DESCRIPTION:${esc(e.description)}`,
    `URL:${e.url}`,
    "TRANSP:TRANSPARENT",
    "BEGIN:VALARM",
    `TRIGGER:${e.alarm}`,
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(e.summary)}`,
    "END:VALARM",
    "END:VEVENT",
  ]);
  return [...head, ...body, "END:VCALENDAR", ""].flatMap((l) => fold(l)).join("\r\n");
}
