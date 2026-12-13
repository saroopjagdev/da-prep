import { ImageResponse } from "next/og";
import { cardFor } from "@/lib/share-card";

export const dynamic = "force-dynamic";

const TONE = { open: "#007e82", soon: "#b7791f", closed: "#5d6e6f", info: "#13334d" } as const;

/** The share picture for one employer: its name and where applications stand today. Cached for an hour at the edge. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const card = cardFor((await params).slug);
  if (!card) return new Response("Not found", { status: 404 });
  const nameSize = card.name.length > 28 ? 56 : card.name.length > 18 ? 72 : 88;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#ffffff", color: "#1A1A1A" }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 40, fontWeight: 700, color: "#13334d" }}>
          Level<span style={{ color: "#007e82" }}>6</span>
          <span style={{ marginLeft: 20, fontSize: 28, fontWeight: 400, color: "#5d6e6f" }}>Degree apprenticeships</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: nameSize, fontWeight: 700, lineHeight: 1.1, color: "#13334d" }}>{card.name}</div>
          <div style={{ display: "flex", marginTop: 28 }}>
            <div style={{ fontSize: 64, fontWeight: 700, color: "#ffffff", background: TONE[card.tone], padding: "10px 32px", borderRadius: 16 }}>{card.headline}</div>
          </div>
          <div style={{ fontSize: 36, marginTop: 24, color: "#3a4a4b" }}>{card.sub}</div>
        </div>
        <div style={{ fontSize: 30, color: "#5d6e6f" }}>Dates, tests and interview guide at level6.uk</div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
  );
}
