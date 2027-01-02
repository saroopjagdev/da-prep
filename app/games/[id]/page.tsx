import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import GuestTry from "@/components/games/GuestTry";
import { PLAYABLE, getGame, providersForGame } from "@/lib/games/catalog";
import { breadcrumbLd } from "@/lib/seo";
import { pageMeta } from "@/lib/site";

export const generateStaticParams = () => PLAYABLE.map((g) => ({ id: g.id }));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const game = getGame((await params).id);
  if (!game || game.href) return { title: "Game not found" };
  return pageMeta({
    title: `${game.name}: game-based assessment practice`,
    description: `${game.tagline}. Practise this kind of task used in game-based assessments (${game.reportedWith[0]}). About ${game.minutes} minutes. Independent practice, not the real test.`,
    path: `/games/${game.id}`,
  });
}

export default async function GamePage({ params }: { params: Promise<{ id: string }> }) {
  const game = getGame((await params).id);
  if (!game || game.href) notFound();

  // The description of the game. With its heading it is the page while accounts load and beside the sign-up card; without it, it
  // sits under the game for someone having their free go, where the game's own heading is already at the top.
  const describe = (withHeading: boolean) => (
    <section className="mx-auto max-w-2xl space-y-3">
      {withHeading && <h1 className="page-title">{game.name}</h1>}
      <p className="font-medium">{game.tagline}</p>
      <p className="text-sm">{game.about}</p>
      <div className="space-y-1 text-sm">
        <h2 className="card-title">What this kind of task is reported to look at</h2>
        <ul className="list-disc pl-5">
          {game.looksAt.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </div>
      <div className="space-y-1 text-sm">
        <h2 className="card-title">Where this style is reported</h2>
        <ul className="list-disc pl-5">
          {game.reportedWith.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <p className="text-xs text-muted">Not announced by employers. Check your own invitation for what you will actually face.</p>
      </div>
      <div className="space-y-1 text-sm">
        <h2 className="card-title">Tips</h2>
        <ul className="list-disc pl-5">
          {game.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </div>
    </section>
  );

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Practice games", path: "/games" }, { name: game.name, path: `/games/${game.id}` }])} />
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <Link href="/games" className="underline">
          All practice games
        </Link>
        {providersForGame(game.id).map((p) => (
          <Link key={p.id} href={`/games/provider/${p.id}`} className="underline">
            More from {p.name}
          </Link>
        ))}
      </p>
      <GuestTry game={game} about={describe(true)} details={describe(false)} />
    </div>
  );
}
