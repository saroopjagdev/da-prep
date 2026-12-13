import Link from "next/link";
import Disclosure from "@/components/Disclosure";
import JsonLd from "@/components/JsonLd";
import { pct, recruitmentStats } from "@/lib/recruitment-stats";
import { articleLd, breadcrumbLd } from "@/lib/seo";
import { timingStats } from "@/lib/timing-stats";
import { pageMeta } from "@/lib/site";

const s = recruitmentStats();
const t = timingStats();

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const monthName = (ym: string) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;

export const metadata = pageMeta({
  title: `How degree apprenticeship employers recruit: what we found across ${s.employers} employers`,
  description: `How many degree apprenticeship employers use online tests, video interviews and assessment centres, how many stages a process has, which test providers they name, and how many offer degree level at all. Counts from our own research of ${s.employers} employers.`,
  path: "/how-employers-recruit",
});


export default function HowEmployersRecruit() {
  const noDegree = s.short.notDegree;
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "How employers recruit", path: "/how-employers-recruit" },
          ]),
          articleLd({
            headline: `How degree apprenticeship employers recruit across ${s.employers} employers`,
            description: "Counts from Level6's own research of employer recruitment processes.",
            path: "/how-employers-recruit",
            dateModified: s.latest,
          }),
        ]}
      />
      <div className="space-y-3">
        <h1 className="page-title">How degree apprenticeship employers recruit</h1>
        <p className="lead">
          Across the {s.employers} employers we have researched in full, {pct(s.onlineAssessment, s.employers)}% record an online assessment, {pct(s.videoInterview, s.employers)}% a video interview and {pct(s.assessmentCentre, s.employers)}% an assessment
          centre, and a typical process has {s.stagesMedian} stages.
        </p>
      </div>

      <section className="space-y-3" aria-labelledby="stages">
        <h2 id="stages" className="section-title">
          What the processes include
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          <li>
            <strong>
              {s.onlineAssessment} of {s.employers}
            </strong>{" "}
            ({pct(s.onlineAssessment, s.employers)}%) have an online assessment recorded: reasoning tests, situational judgement, games or a behavioural questionnaire.
          </li>
          <li>
            <strong>
              {s.videoInterview} of {s.employers}
            </strong>{" "}
            ({pct(s.videoInterview, s.employers)}%) record a video interview, usually one-way, where you answer on-screen questions to a camera.
          </li>
          <li>
            <strong>
              {s.assessmentCentre} of {s.employers}
            </strong>{" "}
            ({pct(s.assessmentCentre, s.employers)}%) record an assessment centre or final-stage event, in person or online.
          </li>
          <li>
            The median process has <strong>{s.stagesMedian} stages</strong>, ranging from {s.stagesMin} to {s.stagesMax}.
          </li>
          <li>
            <strong>
              {s.rolling} of {s.employers}
            </strong>{" "}
            ({pct(s.rolling, s.employers)}%) review applications as they arrive, so they can close before the stated date.
          </li>
        </ul>
      </section>

      {s.providers.length > 0 && (
        <section className="space-y-3" aria-labelledby="providers">
          <h2 id="providers" className="section-title">
            Which test providers employers name
          </h2>
          <p className="text-sm text-muted">The number of the {s.employers} researched employers whose guide names each provider for its online assessment. Many employers do not name their provider, so these are minimum counts.</p>
          <ul className="grid gap-2 text-sm sm:grid-cols-2">
            {s.providers.map((p) => (
              <li key={p.name} className="card flex justify-between p-3">
                <span className="font-semibold">{p.name}</span>
                <span className="text-muted">{p.firms}</span>
              </li>
            ))}
          </ul>
          <p className="text-sm">
            <Link href="/games" className="underline">
              Practice games and providers
            </Link>
            {" · "}
            <Link href="/tests" className="underline">
              Practice tests
            </Link>
          </p>
        </section>
      )}

      <section className="space-y-3" aria-labelledby="level">
        <h2 id="level" className="section-title">
          Is it a degree apprenticeship at all?
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-sm">
          <li>
            <strong>
              {s.degreeLevel} of {s.employers}
            </strong>{" "}
            researched employers list at least one degree-level programme.
          </li>
          <li>
            We also read the programme pages of {s.short.total} more employers, one at a time. Of those, {s.short.degree} offer degree level, {s.short.mixed} offer degree and other levels, <strong>{noDegree} offer none we could find</strong>, and {s.short.unclear}{" "}
            do not state a level on their programme page.
          </li>
          <li>
            So when you search &quot;[employer] degree apprenticeship&quot;, check the level: some of the best-known school leaver programmes are Level 3 or Level 4, not degrees. Our{" "}
            <Link href="/learn/apprenticeship-levels-explained" className="underline">
              levels guide
            </Link>{" "}
            explains the difference.
          </li>
        </ul>
      </section>

      <section className="space-y-3" aria-labelledby="questions">
        <h2 id="questions" className="section-title">
          What employers ask
        </h2>
        <p className="text-sm">
          We hold {s.reportedQuestions} interview questions reported by candidates across {s.employersWithQuestions} employers, {" "}
          <Link href="/interview-questions" className="underline">
            Read them by type and employer
          </Link>
          .
        </p>
      </section>

      {t.dated > 0 && (
        <section className="space-y-3" aria-labelledby="timing">
          <h2 id="timing" className="section-title">
            When they open, and how long you have
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-sm">
            <li>
              <strong>{t.dated}</strong> employers have a confirmed opening date on our{" "}
              <Link href="/deadlines" className="underline">
                deadlines page
              </Link>
              . They open in: {t.byMonth.map((m) => `${monthName(m.month)} (${m.n})`).join(", ")}.
            </li>
            <li>
              <strong>{t.rolling}</strong> of them review applications as they arrive and close once places are filled, so there is no closing date to wait for.
            </li>
            {t.medianDays !== null && (
              <li>
                Among the {t.fixed} with a fixed closing date, the middle window is <strong>{t.medianDays} days</strong> (shortest {t.shortest}, longest {t.longest}).
              </li>
            )}
          </ul>
          <p className="text-sm">
            <Link href="/calendar" className="underline">
              Put these dates in your calendar
            </Link>{" "}
            and each opening and closing date will remind you.
          </p>
        </section>
      )}

      <Disclosure title="How we counted, and what this does not show">
        <ul className="list-disc space-y-1 pl-5">
          <li>Each count is how many researched employer guides record that stage or feature. A guide that does not record a stage may still have one: the research reads public employer pages and candidate reports, and some processes are not published.</li>
          <li>The {s.employers} researched employers are mostly large banks, professional services, engineering and technology firms, not every employer, so the figures describe those, not apprenticeships in general.</li>
          <li>The closed Civil Service Fast Track is left out because it is a historic process.</li>
        </ul>
      </Disclosure>

    </div>
  );
}
