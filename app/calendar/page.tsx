import Link from "next/link";
import CalendarButtons from "@/components/CalendarButtons";
import JsonLd from "@/components/JsonLd";
import TrackOnMount from "@/components/TrackOnMount";
import { feedEvents } from "@/lib/calendar-feed";
import { breadcrumbLd } from "@/lib/seo";
import { SECTORS } from "@/lib/sectors";
import { SITE_URL, pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Degree apprenticeship dates in your phone calendar",
  description: "Subscribe once and every opening and closing date for UK degree apprenticeships appears in your calendar, with a reminder three days before each deadline. Free, no account.",
  path: "/calendar",
});

// The count follows the calendar, so rebuild daily.
export const revalidate = 86400;

export default function CalendarPage() {
  const events = feedEvents(new Date());
  const closing = events.filter((e) => e.summary.startsWith("Closes")).length;
  const opening = events.length - closing;
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Calendar", path: "/calendar" }])} />
      <TrackOnMount event="calendar_view" />
      <div className="space-y-2">
        <h1 className="page-title">Every degree apprenticeship date, in your calendar</h1>
        <p className="text-muted">
          Subscribe once. Opening and closing dates appear in the calendar on your phone, with a reminder three days before each deadline, and they update on their own as employers confirm dates.
        </p>
      </div>

      <section className="card space-y-4 p-5" aria-labelledby="all">
        <h2 id="all" className="section-title">All employers</h2>
        <p className="text-sm text-muted">
          {closing} closing dates and {opening} opening dates are in it today. Only employers with a confirmed date are included, so there are no guesses.
        </p>
        <CalendarButtons feed={`${SITE_URL}/calendar.ics`} label="all employers" />
      </section>

      <section className="space-y-3" aria-labelledby="sector">
        <h2 id="sector" className="section-title">Just one sector</h2>
        <p className="text-sm text-muted">Same calendar, only the employers in a sector you care about.</p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {SECTORS.map((s) => (
            <li key={s.id} className="card space-y-3 p-4">
              <p className="font-semibold">{s.name}</p>
              <CalendarButtons feed={`${SITE_URL}/calendar.ics?sector=${s.id}`} label={s.name} />
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2 text-sm text-muted" aria-labelledby="how">
        <h2 id="how" className="section-title">How it works</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Your calendar app checks for changes on its own, usually every few hours. Google Calendar can take up to a day to show a change.</li>
          <li>It is read-only. To keep your own applications, with notes and a status, use the <Link href="/opportunities" className="underline">tracker</Link>.</li>
          <li>Dates change and employers can close early, so each event links to the employer&apos;s guide, and you should confirm on their own page before you apply.</li>
          <li>To stop, delete the calendar from your calendar app. We never see who subscribes.</li>
        </ul>
      </section>
    </div>
  );
}
