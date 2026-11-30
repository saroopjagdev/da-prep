import Link from "next/link";
import type { Game } from "@/lib/games/catalog";

/** A game to choose: its name, one line on what it is, how long, and whether it has right answers. Plain markup, so server pages can use it. */
export default function GameCard({ game }: { game: Game }) {
  return (
    <li className="card card-hover flex flex-col gap-3 p-4">
      <div className="space-y-1">
        <h3 className="card-title">{game.name}</h3>
        <p className="text-sm text-muted">{game.tagline}</p>
      </div>
      <div className="mt-auto flex items-center justify-between gap-3 pt-1">
        <span className="text-xs text-muted">
          {game.minutes} min · {game.kind === "traits" ? "no right answers" : "scored"}
        </span>
        <Link href={game.href ?? `/games/${game.id}`} className="btn btn-primary !px-4 !py-1.5 !text-sm">
          {game.href ? "Open" : "Play"}
        </Link>
      </div>
    </li>
  );
}
