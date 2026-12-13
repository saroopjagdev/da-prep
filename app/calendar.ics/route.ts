import { buildFeed, isSectorParam } from "@/lib/calendar-feed";

export const dynamic = "force-dynamic";

/**
 * The subscribable calendar of opening and closing dates. Calendar apps fetch it on their own every few hours, so it
 * is cached for an hour and takes no personal data. ?sector=finance (and so on) narrows it to one sector.
 */
export function GET(req: Request) {
  const sector = new URL(req.url).searchParams.get("sector");
  if (sector && !isSectorParam(sector)) return new Response("Unknown sector", { status: 404 });
  return new Response(buildFeed(new Date(), sector && isSectorParam(sector) ? sector : undefined), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="level6${sector ? `-${sector}` : ""}.ics"`,
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=43200",
    },
  });
}
