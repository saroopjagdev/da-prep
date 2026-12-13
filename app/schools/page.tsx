import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import PrintButton from "@/components/PrintButton";
import { CONTACT_EMAIL } from "@/lib/legal";
import { FREE_GAMES, FREE_INTERVIEWS, FREE_PRACTICE, FREE_REVIEWS } from "@/lib/plans";
import { breadcrumbLd } from "@/lib/seo";
import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Level6 for schools and colleges: degree apprenticeship lessons and handouts",
  description: "Four short activities, a printable deadline list and a parents' guide to help sixth formers apply for degree apprenticeships. Free for students to use, with nothing to install.",
  path: "/schools",
});

const ACTIVITIES = [
  { mins: 10, title: "What is open this week", body: "Print the deadline list and hand it out. Each student circles two employers that suit them and writes down the closing dates.", href: "/deadlines", cta: "Open the deadline list" },
  { mins: 15, title: "Read how one employer recruits", body: "Each student picks a guide and lists the stages in order: the application, any online tests, any video interview and the assessment centre. Compare lists in pairs.", href: "/employers", cta: "Choose an employer guide" },
  { mins: 20, title: "Try a test, then talk about it", body: "On screens, students try a short practice test or game, then discuss what it was measuring and how they would prepare for the real one.", href: "/practice", cta: "Open the practice tests" },
  { mins: 5, title: "Put the dates in their phones", body: "Students subscribe to the calendar so every opening and closing date reminds them, with no sign-up needed.", href: "/calendar", cta: "Subscribe to the calendar" },
] as const;

export default function Schools() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "For schools", path: "/schools" }])} />
      <div className="space-y-2">
        <h1 className="page-title">Level6 for schools and colleges</h1>
        <p className="text-muted">
          Level6 helps students apply for degree apprenticeships: jobs with an employer that include a university degree paid for by the employer. This page has four short activities for a form period or careers lesson, and handouts for students and parents.
        </p>
        <div className="flex flex-wrap gap-3 print:hidden">
          <PrintButton>Print this page</PrintButton>
          <Link href="/deadlines" className="btn btn-secondary">Printable deadline list</Link>
          <Link href="/parents" className="btn btn-secondary">Page for parents</Link>
        </div>
      </div>

      <section className="space-y-3" aria-labelledby="activities">
        <h2 id="activities" className="section-title">Four activities, five to twenty minutes each</h2>
        <ol className="space-y-3">
          {ACTIVITIES.map((a, i) => (
            <li key={a.title} className="card space-y-1 p-4">
              <p className="font-semibold">
                {i + 1}. {a.title} <span className="text-sm font-normal text-muted">({a.mins} minutes)</span>
              </p>
              <p className="text-sm">{a.body}</p>
              <Link href={a.href} className="text-sm font-semibold underline print:hidden">{a.cta}</Link>
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-2" aria-labelledby="free">
        <h2 id="free" className="section-title">What students get free</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>The list of employers, their guides and closing dates, with no account.</li>
          <li>With a free account (16 and over, no card): the application tracker with deadline emails, plus {FREE_PRACTICE} practice test, {FREE_REVIEWS} CV or statement review, {FREE_INTERVIEWS} AI mock interview and {FREE_GAMES} practice game round to start with.</li>
          <li>Students who prefer not to sign up can still use the calendar and every guide.</li>
        </ul>
      </section>

      <section className="space-y-2" aria-labelledby="safe">
        <h2 id="safe" className="section-title">Data and safeguarding</h2>
        <p className="text-sm">
          Level6 is for students aged 16 and over. We show no advertising, we do not track students across other sites, and we never make their work public. The{" "}
          <Link href="/privacy" className="underline">privacy notice</Link> lists exactly what we keep and why. Level6 is independent guidance and is not affiliated with any employer named.
        </p>
      </section>

      <section className="card space-y-2 p-5 print:hidden" aria-labelledby="help">
        <h2 id="help" className="section-title">Tell us what would help your students</h2>
        <p className="text-sm text-muted">
          If you run careers at a school or college, we would like to hear what would make this more useful in your lessons.
        </p>
        {CONTACT_EMAIL ? (
          <a href={`mailto:${CONTACT_EMAIL}?subject=Level6%20for%20our%20school`} className="btn btn-primary">Email us</a>
        ) : (
          <Link href="/about" className="btn btn-primary">Contact us</Link>
        )}
      </section>
    </div>
  );
}
