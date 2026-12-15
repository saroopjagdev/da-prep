import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FIRMS, getFirm } from "@/lib/firms";
import { extraAdvice, extraBlocks, extraOaTests } from "@/lib/firms/dedupe";
import { brief, glance, practiceLinks } from "@/lib/firms/glance";
import { providersForText } from "@/lib/games/providers";
import JsonLd from "@/components/JsonLd";
import LiteEmployerPage, { liteDescription, liteTitle } from "@/components/LiteEmployerPage";
import { LITE_EMPLOYERS, liteBySlug } from "@/lib/lite-employers";
import Disclosure from "@/components/Disclosure";
import ShareButton from "@/components/ShareButton";
import { logoPath } from "@/lib/logos";
import FollowBox from "@/components/FollowBox";
import { alertKey } from "@/lib/alerts";
import { titleTail } from "@/lib/employer-title";
import { opportunityRows } from "@/lib/opportunities";
import { articleLd, breadcrumbLd } from "@/lib/seo";
import { pageMeta } from "@/lib/site";

export const generateStaticParams = () => [...FIRMS.map((f) => ({ slug: f.slug })), ...LITE_EMPLOYERS.map((l) => ({ slug: l.slug }))];

/** The firm sector labels are free text ("Banking / financial services"), so group them into a few families to link similar guides. */
const FAMILIES: [string, RegExp][] = [
  ["engineering and defence", /aerospace|defence|engineering|automotive|manufactur|nuclear/i],
  ["finance", /bank|financ|insurance|wealth|regulat|asset/i],
  ["technology", /tech|telecom|network|software|data/i],
  ["professional services", /professional services|consult/i],
  ["public sector", /public sector|civil service|policing/i],
];
const sectorFamily = (sector: string) => FAMILIES.find(([, re]) => re.test(sector))?.[0] ?? sector;

// The application window in the page's search snippet follows the calendar, so rebuild hourly (like the tracker).
export const revalidate = 86400;

/** "Applications open until 18 December 2026." and the like, from the tracker's dates; empty when we have none. */
function windowLine(slug: string): string {
  const r = opportunityRows(new Date()).find((x) => x.slug === slug);
  if (!r) return "";
  if (r.status === "open") return r.rolling ? "Applications are open and close when full." : r.closes ? `Applications are open until ${r.closes}.` : "Applications are open.";
  if (r.status === "opening-soon" && r.opens) return `Applications open ${r.opens}.`;
  return "";
}

/** "Pay: ..." from the firm's sourced pay line, so searches for the salary see the figure in the snippet; empty without a £ figure. */
function payLine(firm: NonNullable<ReturnType<typeof getFirm>>): string {
  const text = firm.pay?.text;
  if (!text || !/£/.test(text)) return "";
  const line = brief(text);
  return line.length <= 140 ? `Pay: ${line}` : "";
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const slug = (await params).slug;
  const firm = getFirm(slug);
  if (!firm) {
    const lite = liteBySlug(slug);
    if (!lite) return { title: "Employer not found" };
    return pageMeta({ title: liteTitle(lite), description: liteDescription(lite), path: `/employers/${lite.slug}`, image: { url: `/card/${lite.slug}`, alt: `${lite.name} degree apprenticeship dates` } });
  }
  const stages = firm.stages.map((s) => s.name.split(/[(:]/)[0].trim().toLowerCase()).join(", ");
  return pageMeta({
    title: `${firm.name} degree apprenticeship 2027: ${titleTail(firm.slug)}`,
    description: `${windowLine(firm.slug)} ${payLine(firm)} How the ${firm.name} degree apprenticeship application works: ${stages}. Entry requirements, reported questions and tips.`.trim().slice(0, 300),
    path: `/employers/${firm.slug}`,
    image: { url: `/card/${firm.slug}`, alt: `${firm.name} degree apprenticeship dates` },
  });
}

/** The first sentence of a longer text, shortened at a word if it is still long. */
const first = (t: string, n = 150) => {
  const s = t.trim().split(/(?<=[.!?])\s/)[0];
  return s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, "")}…` : s;
};

/** One line on where applications stand, from the tracker's dates. Empty when we have none. */
function statusOf(slug: string): { label: string; tone: "open" | "soon" | "closed" } | null {
  const r = opportunityRows(new Date()).find((x) => x.slug === slug);
  if (!r) return null;
  const short = (t: string | undefined | null) => (t && t.length <= 24 ? t : null);
  if (r.status === "open") return { label: r.rolling ? "Open, closes when full" : short(r.closes) ? `Open until ${short(r.closes)}` : "Open", tone: "open" };
  if (r.status === "opening-soon") return { label: short(r.opens) ? `Opens ${short(r.opens)}` : "Opening soon", tone: "soon" };
  if (r.status === "closed") return { label: "Closed for now", tone: "closed" };
  return null;
}

const TONE = { open: "bg-mint-50 text-mint-600", soon: "bg-sun-50 text-sun-700", closed: "bg-soft text-muted" } as const;

export default async function FirmPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const firm = getFirm(slug);
  if (!firm) {
    const lite = liteBySlug(slug);
    if (lite) return <LiteEmployerPage e={lite} />;
    notFound();
  }

  const logo = logoPath(firm.slug);
  const sourced = extraBlocks(firm);
  const oaTests = extraOaTests(firm);
  const advice = extraAdvice(firm);
  const status = statusOf(firm.slug);
  const followRow = opportunityRows(new Date()).find((x) => x.slug === firm.slug);
  const family = sectorFamily(firm.sector);
  const similar = FIRMS.filter((f) => f.slug !== firm.slug && sectorFamily(f.sector) === family).slice(0, 8);
  const links = practiceLinks(firm);
  const [mainLink, ...otherLinks] = links;
  const facts = glance(firm).filter((r) => r.label !== "Stages" && !(status && r.label === "Dates"));
  const stages = [...firm.stages].sort((a, b) => a.order - b.order);
  const doList = firm.dayToDay?.slice(0, 4) ?? [];
  const questions = firm.questions;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Employer guides", path: "/employers" },
            { name: firm.name, path: `/employers/${firm.slug}` },
          ]),
          articleLd({
            headline: `${firm.name} degree apprenticeship: process, tests and interview`,
            description: `How the ${firm.name} degree apprenticeship application works, with dates, entry requirements and tips.`,
            path: `/employers/${firm.slug}`,
            dateModified: firm.lastVerified,
          }),
        ]}
      />

      <header className="space-y-4">
        <Link className="text-sm underline" href="/employers">
          All employer guides
        </Link>
        <div className="flex items-center gap-4">
          {logo && (
            <span className="flex h-16 w-28 shrink-0 items-center justify-center rounded-xl border border-line bg-white p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo} alt={`${firm.name} logo`} className="max-h-full max-w-full object-contain" height={48} />
            </span>
          )}
          <div className="min-w-0 flex-1 space-y-1">
            <h1 className="page-title !mt-0">{firm.name}</h1>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <span>{firm.sector}</span>
              {status && <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE[status.tone]}`}>{status.label}</span>}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {mainLink && (
            <Link href={mainLink.href} className="btn btn-primary">
              {mainLink.label}
            </Link>
          )}
          <ShareButton title={`${firm.name} degree apprenticeship guide`} text={`How the ${firm.name} degree apprenticeship application works, with dates and tips`} label="Share" />
        </div>
      </header>

      {followRow && <FollowBox employerKey={alertKey(followRow)} name={firm.name} path={`/employers/${firm.slug}`} placement="guide-top" />}

      <section aria-label="Key facts" className={`grid gap-3 sm:grid-cols-2 ${facts.length % 3 === 0 ? "lg:grid-cols-3" : "[&>*:last-child:nth-child(odd)]:sm:col-span-2"}`}>
        {facts.map((r) => (
          <div key={r.label} className="card flex flex-col gap-1 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{r.label}</p>
            <p className="line-clamp-4 text-sm">{r.value}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="process" className="space-y-3">
        <h2 id="process" className="section-title">
          The process, {stages.length} stages
        </h2>
        <ol className="space-y-2">
          {stages.map((s) => {
            const rest = s.format.trim().slice(first(s.format, 10_000).length).trim();
            const games = providersForText(`${s.name} ${s.provider ?? ""} ${s.format}`);
            const hasMore = rest || s.tips.length > 0 || s.passMarkNotes || games.length > 0 || s.durationMins;
            const label = (
              <>
                <span className="mr-2 inline-grid h-6 w-6 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">{s.order}</span>
                <span className="font-semibold">{s.name.split(/[(:]/)[0].trim()}</span>
                {s.provider && <span className="text-muted"> · {s.provider.split(/[(;]/)[0].trim()}</span>}
              </>
            );
            if (!hasMore)
              return (
                <li key={s.order} className="rounded-xl border border-line bg-white px-4 py-3 text-sm">
                  <p>{label}</p>
                  <p className="mt-1 text-muted">{first(s.format)}</p>
                </li>
              );
            return (
              <li key={s.order}>
                <details className="group rounded-xl border border-line bg-white">
                  <summary className="cursor-pointer list-none px-4 py-3 text-sm">
                    <span className="flex items-start justify-between gap-3">
                      <span>
                        <span className="block">{label}</span>
                        <span className="mt-1 block text-muted">{first(s.format)}</span>
                      </span>
                      <span aria-hidden="true" className="mt-0.5 text-muted transition-transform group-open:rotate-180">
                        ⌄
                      </span>
                    </span>
                  </summary>
                  <div className="space-y-2 border-t border-line px-4 py-3 text-sm">
                    {(rest || s.durationMins) && (
                      <p>
                        {rest}
                        {s.durationMins ? `${rest ? " " : ""}About ${s.durationMins} minutes.` : ""}
                      </p>
                    )}
                    {s.passMarkNotes && <p className="text-muted">{s.passMarkNotes}</p>}
                    {s.tips.length > 0 && (
                      <ul className="list-disc space-y-1 pl-5">
                        {s.tips.map((t) => (
                          <li key={t}>{t}</li>
                        ))}
                      </ul>
                    )}
                    {games.map((p) => (
                      <p key={p.id}>
                        <Link href={`/games/provider/${p.id}`} className="font-semibold underline">
                          Practise the {p.name} games
                        </Link>
                      </p>
                    ))}
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      </section>

      {followRow && <FollowBox employerKey={alertKey(followRow)} name={firm.name} path={`/employers/${firm.slug}`} placement="guide-process" />}

      {otherLinks.length > 0 && (
      <section aria-labelledby="practise" className="space-y-3">
          <h2 id="practise" className="section-title">
            Practise for {firm.name}
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {otherLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="card card-hover flex h-full items-center px-4 py-3 text-sm font-semibold">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {firm.values.length > 0 && (
        <section aria-labelledby="values" className="space-y-3">
          <h2 id="values" className="section-title">
            What they assess you on
          </h2>
          <ul className="flex flex-wrap gap-2">
            {firm.values.map((v) => (
              <li key={v} className="rounded-full border border-line bg-white px-3 py-1.5 text-sm">
                {v}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="More detail" className="space-y-2">
        {doList.length > 0 && (
          <Disclosure title="What you would actually do">
            <ul className="list-disc space-y-1 pl-5">
              {doList.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </Disclosure>
        )}
        <Disclosure title={`Programmes and entry (${firm.programmes.length})`}>
          <ul className="list-disc space-y-1 pl-5">
            {firm.programmes.map((p) => (
              <li key={p.name}>
                {p.name} ({p.level}){p.degree && ` · ${p.degree}`}
                {p.locations && ` · ${p.locations.join(", ")}`}
              </li>
            ))}
          </ul>
          <p>{[firm.entry.ucas, firm.entry.predictedGrades, firm.entry.other].filter(Boolean).join(" · ") || "Entry requirements not confirmed."}</p>
        </Disclosure>
        {firm.oa && (oaTests.length > 0 || firm.oa.styleNotes) && (
          <Disclosure title={`Online assessment: ${firm.oa.provider.split(/[;(]/)[0].trim().slice(0, 40)}`}>
            <ul className="list-disc space-y-1 pl-5">
              {oaTests.map((t) => (
                <li key={t.name}>
                  {t.name}: {t.format}
                  {t.items ? ` · ${t.items} items` : ""}
                  {t.timeMins ? ` · ${t.timeMins} min` : ""}
                  {t.notes ? ` · ${t.notes}` : ""}
                </li>
              ))}
            </ul>
            {firm.oa.styleNotes && <p className="text-muted">{firm.oa.styleNotes}</p>}
          </Disclosure>
        )}
        {sourced.map(({ label, v }) => (
          <Disclosure key={label} title={label}>
            <p>{v.text}</p>
          </Disclosure>
        ))}
        {firm.whyThisFirm && firm.whyThisFirm.length > 0 && (
          <Disclosure title="Talking points for “why us?”">
            <ul className="list-disc space-y-1 pl-5">
              {firm.whyThisFirm.map((w) => (
                <li key={w.text}>{w.text}</li>
              ))}
            </ul>
          </Disclosure>
        )}
        {questions.length > 0 && (
          <Disclosure title={`Questions candidates report (${questions.length})`}>
            <ul className="space-y-2">
              {questions.map((q) => (
                <li key={q.question}>
                  <span className="text-muted">{q.stage}:</span> {q.question}
                </li>
              ))}
            </ul>
          </Disclosure>
        )}
        {advice.length > 0 && (
          <Disclosure title="Advice for this employer">
            <ul className="list-disc space-y-1 pl-5">
              {advice.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </Disclosure>
        )}
      </section>

      {similar.length > 0 && (
        <section aria-labelledby="similar" className="space-y-3">
          <h2 id="similar" className="section-title">
            Compare with similar employers
          </h2>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {similar.map((s) => (
              <li key={s.slug}>
                <Link href={`/employers/${s.slug}`} className="card card-hover flex h-full items-center px-3 py-2.5 text-sm font-semibold">
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
