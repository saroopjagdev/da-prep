import Link from "next/link";
import { GUIDE_TOPICS, guidesInTopic } from "@/lib/guides";
import { RESOURCE_LINKS } from "@/lib/nav";

export const metadata = {
  title: "Resources",
  description: "Free guides to degree apprenticeship applications: process, tips, timeline, sectors, employers and FAQ.",
};

export default function Learn() {
  return (
    <div className="space-y-10">
      <div className="max-w-2xl space-y-3">
        <h1 className="page-title">Resources</h1>
        <p className="lead">
          Short guides to how degree apprenticeship applications work.
        </p>
      </div>
      <nav aria-label="Guide topics" className="flex flex-wrap gap-2 text-sm">
        {GUIDE_TOPICS.map((t) => (
          <a key={t.id} href={`#${t.id}`} className="chip">
            {t.label}
          </a>
        ))}
      </nav>
      {GUIDE_TOPICS.map((t) => (
        <section key={t.id} id={t.id} className="scroll-mt-20 space-y-4" aria-labelledby={`${t.id}-h`}>
          <div className="space-y-1">
            <h2 id={`${t.id}-h`} className="text-xl font-bold tracking-tight">
              {t.label}
            </h2>
            <p className="text-sm text-muted">{t.blurb}</p>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {guidesInTopic(t.id).map((g) => (
              <li key={g.slug}>
                <Link href={`/learn/${g.slug}`} className="card card-hover group flex h-full flex-col gap-1.5 p-4">
                  <h3 className="font-bold tracking-tight">{g.title}</h3>
                  <p className="line-clamp-2 flex-1 text-sm text-muted">{g.description}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <h2 className="text-xl font-bold tracking-tight">More resources</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {RESOURCE_LINKS.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="card card-hover group flex h-full flex-col gap-1.5 p-4">
              <h3 className="font-bold tracking-tight">{l.label}</h3>
              <p className="line-clamp-2 flex-1 text-sm text-muted">{l.blurb}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
