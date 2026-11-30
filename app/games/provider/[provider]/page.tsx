import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Disclosure from "@/components/Disclosure";
import JsonLd from "@/components/JsonLd";
import GameCard from "@/components/games/GameCard";
import { getGame } from "@/lib/games/catalog";
import { firmsForProvider } from "@/lib/games/firms";
import { GENERAL_ID, PREPARE_GENERAL, PROVIDERS, getProvider } from "@/lib/games/providers";
import { articleLd, breadcrumbLd } from "@/lib/seo";
import { pageMeta } from "@/lib/site";

export const generateStaticParams = () => PROVIDERS.map((p) => ({ provider: p.id }));

export async function generateMetadata({ params }: { params: Promise<{ provider: string }> }): Promise<Metadata> {
  const p = getProvider((await params).provider);
  if (!p) return { title: "Provider not found" };
  return pageMeta({
    title: p.seoTitle ?? `${p.name} practice: games and employers that use them`,
    description: `${p.summary} See which degree apprenticeship employers use ${p.name} and practise the matching games. Independent practice, not the real tests.`,
    path: `/games/provider/${p.id}`,
  });
}

export default async function ProviderPage({ params }: { params: Promise<{ provider: string }> }) {
  const p = getProvider((await params).provider);
  if (!p) notFound();
  const firms = firmsForProvider(p.id);
  const games = p.gameIds.map((id) => getGame(id)).filter((g) => g !== undefined);
  const others = PROVIDERS.filter((o) => o.id !== p.id && o.id !== GENERAL_ID);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <JsonLd
        data={[
          breadcrumbLd([{ name: "Home", path: "/" }, { name: "Practice games", path: "/games" }, { name: p.name, path: `/games/provider/${p.id}` }]),
          articleLd({ headline: p.seoTitle ?? `${p.name} practice`, description: p.summary, path: `/games/provider/${p.id}`, dateModified: p.checked }),
        ]}
      />
      <p className="text-sm">
        <Link href="/games" className="underline">
          All providers and games
        </Link>
      </p>
      <div className="max-w-2xl space-y-2">
        <h1 className="page-title">{p.name} practice</h1>
        <p className="lead">{p.summary}</p>
      </div>

      <section className="space-y-3" aria-labelledby="games">
        <h2 id="games" className="text-lg font-semibold">
          Choose a game
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {games.map((g) => (
            <GameCard key={g.id} game={g} />
          ))}
        </ul>
      </section>

      <section className="space-y-3" aria-labelledby="know">
        <h2 id="know" className="text-lg font-semibold">
          What to expect
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {p.whatWeKnow.slice(0, 3).map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
        {p.whatWeKnow.length > 3 && (
          <Disclosure title={`More about ${p.name} (${p.whatWeKnow.length - 3})`}>
            <ul className="list-disc space-y-1 pl-5">
              {p.whatWeKnow.slice(3).map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </Disclosure>
        )}
        {p.caution && <p className="callout bg-sun-50 text-sm">{p.caution}</p>}
      </section>

      {firms.length > 0 && (
        <section className="space-y-3" aria-labelledby="firms">
          <h2 id="firms" className="text-lg font-semibold">
            Employers that mention it
          </h2>
          <ul className="flex flex-wrap gap-2">
            {firms.map((f) => (
              <li key={f.slug}>
                <Link href={`/employers/${f.slug}`} className="chip">
                  {f.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2" aria-label="More">
        {p.faqs?.map((f) => (
          <Disclosure key={f.q} title={f.q}>
            <p className="text-muted">{f.a}</p>
          </Disclosure>
        ))}
        <Disclosure title="How to prepare for any game-based assessment">
          <ul className="list-disc space-y-1 pl-5">
            {PREPARE_GENERAL.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </Disclosure>
      </section>

      <section className="space-y-2" aria-labelledby="others">
        <h2 id="others" className="text-lg font-semibold">
          Other game-based assessment providers
        </h2>
        <ul className="flex flex-wrap gap-2 text-sm">
          {others.map((o) => (
            <li key={o.id}>
              <Link href={`/games/provider/${o.id}`} className="btn btn-secondary">
                {o.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
