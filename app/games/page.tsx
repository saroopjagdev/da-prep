import Link from "next/link";
import AccountNote from "@/components/AccountNote";
import AreaTabs from "@/components/AreaTabs";
import JsonLd from "@/components/JsonLd";
import GameCard from "@/components/games/GameCard";
import { GAME_DISCLAIMER, GAMES } from "@/lib/games/catalog";
import { firmsForProvider } from "@/lib/games/firms";
import { PROVIDERS } from "@/lib/games/providers";
import { breadcrumbLd } from "@/lib/seo";
import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Game-based assessment practice: Arctic Shores, Pymetrics and HireVue style games",
  description:
    "Find out which degree apprenticeship employers use game-based assessments, which provider they use, and practise the matching games. Free with an account. Independent practice, not the real tests.",
  path: "/games",
});


export default function Games() {
  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Practice games", path: "/games" }])} />
      <AreaTabs area="tests" current="/games" />
      <div className="max-w-2xl space-y-2">
        <h1 className="page-title">Practice games</h1>
        <p className="lead">Many employers now start with short games. Pick the provider your employer uses, or any game.</p>
      </div>
      <AccountNote>Playing a game needs a free account, which also gives you the tracker, deadline emails and your first practice test.</AccountNote>

      <section className="space-y-3" aria-labelledby="providers">
        <h2 id="providers" className="text-lg font-semibold">
          Start with the test provider
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {PROVIDERS.map((p) => {
            const firms = firmsForProvider(p.id);
            return (
              <li key={p.id} className="card card-hover flex flex-col gap-3 p-5">
                <div className="space-y-1">
                  <h3 className="text-base font-bold">{p.name}</h3>
                  <p className="text-sm text-muted">{p.summary}</p>
                </div>
                {firms.length > 0 && (
                  <p className="text-xs text-muted">
                    Used by {firms.slice(0, 4).map((f) => f.name).join(", ")}
                    {firms.length > 4 && ` and ${firms.length - 4} more`}
                  </p>
                )}
                <div className="mt-auto">
                  <Link href={`/games/provider/${p.id}`} className="btn btn-primary !py-2">
                    Open {p.name}
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="space-y-3" aria-labelledby="all">
        <h2 id="all" className="text-lg font-semibold">
          Or pick any game
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES.map((g) => (
            <GameCard key={g.id} game={g} />
          ))}
        </ul>
      </section>
      <p className="text-xs text-muted">{GAME_DISCLAIMER}</p>
    </div>
  );
}
