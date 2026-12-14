"use client";

import Link from "next/link";
import { track } from "@/lib/funnel";

/** A one-line strip pointing at the calendar page, for places where people are already looking at dates. */
export default function CalendarPrompt({ placement }: { placement: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-4">
      <div className="space-y-0.5">
        <p className="font-semibold">Get every opening and closing date in your phone&apos;s calendar</p>
        <p className="text-sm text-muted">Free, no account needed. A reminder arrives three days before each deadline.</p>
      </div>
      <Link href="/calendar" className="btn btn-primary" onClick={() => track("calendar_prompt_click", { label: placement })}>
        Add to my calendar
      </Link>
    </div>
  );
}
