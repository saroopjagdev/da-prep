"use client";

import { track } from "@/lib/funnel";

/** The three ways to take the feed: Apple and Outlook (webcal), Google, or copy the plain link. Each press is counted once, anonymously. */
export default function CalendarButtons({ feed, label }: { feed: string; label: string }) {
  const webcal = feed.replace(/^https?:/, "webcal:");
  const google = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        <a href={webcal} className="btn btn-primary" onClick={() => track("calendar_subscribe", { label: "apple-outlook" })}>
          Apple or Outlook calendar
        </a>
        <a href={google} target="_blank" rel="noreferrer" className="btn btn-primary" onClick={() => track("calendar_subscribe", { label: "google" })}>
          Google Calendar
        </a>
      </div>
      <p className="text-sm text-muted">
        Or paste this link into any calendar app that can subscribe to a calendar ({label}):
      </p>
      <input readOnly value={feed} aria-label="Calendar link" className="input w-full font-mono text-xs" onFocus={(e) => e.currentTarget.select()} onClick={() => track("calendar_subscribe", { label: "copy" })} />
    </div>
  );
}
