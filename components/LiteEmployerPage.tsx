import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import { getProvider } from "@/lib/games/providers";
import { VERDICT_NOTE, type LiteEmployer } from "@/lib/lite-employers";
import FollowBox from "@/components/FollowBox";
import { alertKey } from "@/lib/alerts";
import { STATUS_LABEL, opportunityRows } from "@/lib/opportunities";
import { SECTOR_BY_ID } from "@/lib/sectors";
import { articleLd, breadcrumbLd } from "@/lib/seo";


/** The title that matches how people search: "<employer> degree apprenticeship 2027" plus what the page actually answers. */
export function liteTitle(e: LiteEmployer): string {
  const tail = { degree: "dates, requirements and how to apply", mixed: "levels offered, dates and how to apply", "not-degree": "what they offer instead", unclear: "what is offered, dates and how to apply" }[e.verdict];
  return `${e.name} degree apprenticeship 2027: ${tail}`;
}

export function liteDescription(e: LiteEmployer): string {
  return e.summary.slice(0, 300);
}

export default function LiteEmployerPage({ e }: { e: LiteEmployer }) {
  const row = opportunityRows(new Date()).find((r) => r.name === (e.trackerName ?? e.name));
  const verdict = VERDICT_NOTE[e.verdict];
  const sectors = e.sectors.map((id) => SECTOR_BY_ID[id]).filter(Boolean);
  const providers = (e.providers ?? []).map((id) => getProvider(id)).filter((p) => p !== undefined);
  const path = `/employers/${e.slug}`;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Employer guides", path: "/employers" },
            { name: e.name, path },
          ]),
          articleLd({ headline: liteTitle(e), description: liteDescription(e), path, dateModified: e.checked }),
        ]}
      />
      <p className="text-sm">
        <Link href="/employers" className="underline">
          All employer guides
        </Link>
      </p>

      <div className="space-y-3">
        <h1 className="page-title">{e.name} degree apprenticeship 2027</h1>
        <p className="lead">{e.summary}</p>
        <a href={e.source} target="_blank" rel="noreferrer" className="btn btn-secondary">
          Open {e.name}&apos;s page
        </a>
      </div>

      {row && <FollowBox employerKey={alertKey(row)} name={e.name} path={`/employers/${e.slug}`} placement="lite" />}

      <details className={`callout text-sm ${e.verdict === "not-degree" || e.verdict === "unclear" ? "bg-sun-50" : "bg-brand-50"}`}>
        <summary className="cursor-pointer font-semibold">{verdict.label}</summary>
        <p className="mt-2">{verdict.text(e.name)}</p>
      </details>

      <section className="card space-y-2 p-4" aria-labelledby="dates">
        <h2 id="dates" className="card-title">
          Dates
        </h2>
        {row ? (
          <>
            <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-[8rem_1fr]">
              <dt className="font-semibold">Status</dt>
              <dd>{STATUS_LABEL[row.status]}</dd>
              <dt className="font-semibold">Opens</dt>
              <dd>{row.opens || "Not stated"}</dd>
              <dt className="font-semibold">Closes</dt>
              <dd>{row.rolling ? "Rolling, closes when full" : row.closes || "Not stated"}</dd>
            </dl>
            {row.note && <p className="text-sm text-muted">{row.note}</p>}
          </>
        ) : (
          <p className="text-sm text-muted">We do not have a confirmed opening or closing date for {e.name}. Check the page we read for the latest, and the closing dates below for everyone else.</p>
        )}
      </section>

      <section className="space-y-2" aria-labelledby="programmes">
        <h2 id="programmes" className="section-title">
          What {e.name} offers
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {e.programmes.map((p) => (
            <li key={p.name}>
              {p.name}
              {p.level ? <span className="text-muted">: {p.level}</span> : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="card space-y-2 p-4" aria-labelledby="details">
        <h2 id="details" className="card-title">
          The details
        </h2>
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[9rem_1fr]">
          {e.qualification && (
            <>
              <dt className="font-semibold">Qualification</dt>
              <dd>{e.qualification}</dd>
            </>
          )}
          {e.duration && (
            <>
              <dt className="font-semibold">How long</dt>
              <dd>{e.duration}</dd>
            </>
          )}
          {e.locations && (
            <>
              <dt className="font-semibold">Where</dt>
              <dd>{e.locations.join(", ")}</dd>
            </>
          )}
          {e.pay && (
            <>
              <dt className="font-semibold">Pay</dt>
              <dd>{e.pay}</dd>
            </>
          )}
          {e.entry && (
            <>
              <dt className="font-semibold">Entry requirements</dt>
              <dd>{e.entry}</dd>
            </>
          )}
          {e.howToApply && (
            <>
              <dt className="font-semibold">How to apply</dt>
              <dd>{e.howToApply}</dd>
            </>
          )}
        </dl>
      </section>

      {e.process && e.process.length > 0 && (
        <section className="space-y-2" aria-labelledby="process">
          <h2 id="process" className="section-title">
            The application process, in order
          </h2>
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            {e.process.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          {providers.length > 0 && (
            <p className="text-sm">
              Its test provider is named on the page:{" "}
              {providers.map((p, i) => (
                <span key={p.id}>
                  {i > 0 && ", "}
                  <Link href={`/games/provider/${p.id}`} className="underline">
                    {p.name}
                  </Link>
                </span>
              ))}
              . Practise the matching games, then read{" "}
              <Link href="/learn/assessment-centre-tips" className="underline">
                assessment centre tips
              </Link>
              .
            </p>
          )}
        </section>
      )}

      {e.notes.length > 0 && (
        <section className="space-y-2" aria-labelledby="notes">
          <h2 id="notes" className="section-title">
            Good to know
          </h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {e.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </section>
      )}

      <section className="card space-y-2 p-4 print:hidden" aria-labelledby="next">
        <h2 id="next" className="card-title">
          Keep going
        </h2>
        <ul className="space-y-1 text-sm">
          <li>
            <Link href="/deadlines" className="underline">
              See who is open now and when they close
            </Link>
          </li>
          <li>
            <Link href="/learn/when-do-degree-apprenticeships-open" className="underline">
              When do degree apprenticeships open for 2027?
            </Link>
          </li>
          {sectors.map((s) => (
            <li key={s.id}>
              <Link href={`/sectors/${s.id}`} className="underline">
                More {s.name.toLowerCase()} employers
              </Link>
            </li>
          ))}
          <li>
            <Link href="/practice" className="underline">
              Practise an aptitude test
            </Link>
          </li>
        </ul>
      </section>

    </div>
  );
}
