import ScoreRing from "@/components/ScoreRing";

// Decorative background for the landing hero: a soft teal wash behind the headline, with product cards floating at the
// edges. Everything here is aria-hidden and pointer-events-none, and the cards only show on wide screens (xl and up),
// where the sides are empty. The floating motion lives in globals.css and stops under prefers-reduced-motion.

const TEAL = "0, 126, 130";

type CardProps = { side: "l" | "r"; adj: number; at: number; row: number; className?: string; children: React.ReactNode };
/**
 * Cards sit about halfway between the edge of the screen and the headline block, on a wide ring. The centre of the gap is
 * (headline half-width 375px + half the screen) / 2 = 190px + 25vw from the centre line, so it scales with the screen.
 * `adj` nudges a card inward (negative) so the ring curves in at the top and bottom.
 *
 * `at` places a card down the FIRST SCREEN (0 = just under the header, 1 = bottom of the window, capped at 880px on tall
 * monitors) so every card is fully visible without scrolling instead of straddling the bottom edge. `row` (0 to 4) keeps
 * at least 150px between neighbouring cards in a column (a card is about 110px tall and drifts up to 24px). Rows that cannot
 * fit are hidden: the bottom row under 830px of window height, the one above it under 690px, and the whole set under 580px.
 */
const Card = ({ side, adj, at, row, className = "", children }: CardProps) => (
  <div
    style={{
      left: `calc(50% ${side === "l" ? "-" : "+"} (190px + 25vw + ${adj}px))`,
      top: `max(calc(min(100vh - 72px, 880px) * ${at}), ${8 + row * 150}px)`,
    }}
    className={`float-card absolute w-[188px] -translate-x-1/2 rounded-xl border border-line bg-white/95 p-3 shadow-[0_14px_34px_-16px_rgba(27,40,41,0.35)] ${row === 4 ? "[@media(max-height:830px)]:hidden" : ""} ${row === 3 ? "[@media(max-height:690px)]:hidden" : ""} ${className}`}
  >
    {children}
  </div>
);
const Label = ({ children }: { children: React.ReactNode }) => (
  <p className="text-[10px] font-bold uppercase tracking-wide text-muted">{children}</p>
);

export default function HeroBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* A soft, gradual teal wash behind the headline */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(70% 48% at 50% 24%, rgba(${TEAL}, 0.15) 0%, rgba(${TEAL}, 0.09) 35%, rgba(${TEAL}, 0.035) 62%, transparent 85%)`,
        }}
      />

      <div className="[@media(max-height:580px)]:hidden">
        <div className="hidden xl:block">
          {/* Left side */}
          <Card side="l" adj={-50} at={0.05} row={0} className="float-a -rotate-3">
            <div className="flex items-center gap-3">
              <ScoreRing value={72} size={52} label="of 100" />
              <p className="text-xs font-semibold leading-snug">Barclays mock interview marked</p>
            </div>
          </Card>
          <Card side="l" adj={-20} at={0.23} row={1} className="float-b rotate-2">
            <Label>Numerical · Q4 of 10</Label>
            <p className="mt-1 text-xs font-semibold leading-snug">Revenue rose from £240k to £288k. What was the % increase?</p>
            <div className="mt-2 grid grid-cols-4 gap-1 text-[10px] font-bold">
              {["15%", "20%", "25%", "48%"].map((o, i) => (
                <span key={o} className={`rounded border px-1 py-0.5 text-center ${i === 1 ? "border-brand-600 bg-brand-50 text-brand-700" : "border-line"}`}>
                  {o}
                </span>
              ))}
            </div>
          </Card>
          <Card side="l" adj={0} at={0.41} row={2} className="float-c -rotate-2">
            <Label>Rolls-Royce</Label>
            <p className="text-sm font-bold">Stage 3 of 5</p>
            <div className="mt-1.5 flex gap-1">
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} className={`h-1.5 flex-1 rounded-full ${i < 3 ? "bg-brand-600" : "bg-line"}`} />
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-muted">Assessment centre next</p>
          </Card>
          <Card side="l" adj={-10} at={0.59} row={3} className="float-d rotate-3">
            <div className="flex items-center justify-between">
              <Label>Video interview</Label>
              <span className="flex items-center gap-1 text-[10px] font-bold text-coral-600">
                <span className="h-1.5 w-1.5 rounded-full bg-coral-600" /> REC
              </span>
            </div>
            <p className="mt-1 text-xs font-semibold leading-snug">Tell us about a time you worked in a team.</p>
            <p className="mt-1.5 font-mono text-xs text-muted">0:48 left</p>
          </Card>
          <Card side="l" adj={-40} at={0.77} row={4} className="float-e -rotate-3">
            <Label>Practice test</Label>
            <p className="text-sm font-bold">7 of 10 correct</p>
            <p className="text-[11px] text-muted">Working shown for every answer</p>
          </Card>

          {/* Right side */}
          <Card side="r" adj={-50} at={0.06} row={0} className="float-b rotate-3">
            <Label>Tracker</Label>
            <p className="text-sm font-bold">HSBC</p>
            <span className="mt-1 inline-block rounded-full bg-mint-50 px-2 py-0.5 text-[11px] font-bold text-mint-600">Open now</span>
          </Card>
          <Card side="r" adj={-20} at={0.24} row={1} className="float-c -rotate-2">
            <div className="flex items-center justify-between">
              <Label>CV review</Label>
              <span className="rounded bg-sun-50 px-1.5 py-0.5 text-[10px] font-bold text-sun-600">68 / 100</span>
            </div>
            <p className="mt-1 text-xs leading-snug">
              <mark className="rounded bg-coral-50 px-0.5 text-coral-600">Helped run a club</mark> at school
            </p>
            <p className="mt-1 text-[11px] text-muted">Add a number: how many members?</p>
          </Card>
          <Card side="r" adj={0} at={0.42} row={2} className="float-d rotate-2">
            <Label>Situational judgement</Label>
            <p className="mt-1 text-xs font-semibold leading-snug">Which response is most effective?</p>
            <div className="mt-2 flex gap-1 text-[10px] font-bold">
              {["A", "B", "C", "D"].map((o, i) => (
                <span key={o} className={`rounded border px-2 py-0.5 ${i === 2 ? "border-brand-600 bg-brand-50 text-brand-700" : "border-line"}`}>
                  {o}
                </span>
              ))}
            </div>
          </Card>
          <Card side="r" adj={-10} at={0.6} row={3} className="float-e -rotate-3">
            <Label>Deadline alert</Label>
            <p className="text-sm font-bold">Closing in 6 days</p>
            <p className="text-[11px] text-muted">An employer you are following</p>
          </Card>
          <Card side="r" adj={-40} at={0.78} row={4} className="float-a rotate-2">
            <Label>Practice game</Label>
            <p className="text-sm font-bold">Balloon: 14 pumps</p>
            <p className="text-[11px] text-muted">Like the games employers use</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
