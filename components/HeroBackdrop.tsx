import ScoreRing from "@/components/ScoreRing";

// Decorative background for the landing hero: a teal spotlight of dots that fades out, with product cards floating at the
// edges. Everything here is aria-hidden and pointer-events-none, and the cards only show on wide screens (xl and up),
// where the sides are empty. The floating motion lives in globals.css and stops under prefers-reduced-motion.

const TEAL = "0, 126, 130";

type CardProps = { side: "l" | "r"; d: number; top: string; className?: string; children: React.ReactNode };
/**
 * Cards sit on a wide ring around the headline block. `d` is how far the card's centre is from the page's centre line; it is
 * capped (50vw - 140px) so on narrower wide screens the card keeps a margin from the edge instead of hugging it.
 */
const Card = ({ side, d, top, className = "", children }: CardProps) => (
  <div
    style={{ left: `calc(50% ${side === "l" ? "-" : "+"} min(${d}px, 50vw - 140px))`, top }}
    className={`float-card absolute w-[188px] -translate-x-1/2 rounded-xl border border-line bg-white/95 p-3 shadow-[0_14px_34px_-16px_rgba(27,40,41,0.35)] ${className}`}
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
      {/* Spotlight: a teal wash, with dots that light up near the headline and fade out */}
      <div className="absolute inset-0" style={{ background: `radial-gradient(55% 40% at 50% 22%, rgba(${TEAL}, 0.12), transparent 75%)` }} />
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `radial-gradient(rgba(${TEAL}, 0.5) 1.3px, transparent 1.3px)`,
          backgroundSize: "20px 20px",
          WebkitMaskImage: "radial-gradient(ellipse 52% 46% at 50% 24%, #000 0%, transparent 72%)",
          maskImage: "radial-gradient(ellipse 52% 46% at 50% 24%, #000 0%, transparent 72%)",
        }}
      />

      <div className="hidden xl:block">
        {/* Left side */}
        <Card side="l" d={440} top="3%" className="float-a -rotate-3">
          <div className="flex items-center gap-3">
            <ScoreRing value={72} size={52} label="of 100" />
            <p className="text-xs font-semibold leading-snug">Barclays mock interview marked</p>
          </div>
        </Card>
        <Card side="l" d={500} top="20%" className="float-b rotate-2">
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
        <Card side="l" d={520} top="38%" className="float-c -rotate-2">
          <Label>Rolls-Royce</Label>
          <p className="text-sm font-bold">Stage 3 of 5</p>
          <div className="mt-1.5 flex gap-1">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i < 3 ? "bg-brand-600" : "bg-line"}`} />
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-muted">Assessment centre next</p>
        </Card>
        <Card side="l" d={515} top="56%" className="float-d rotate-3">
          <div className="flex items-center justify-between">
            <Label>Video interview</Label>
            <span className="flex items-center gap-1 text-[10px] font-bold text-coral-600">
              <span className="h-1.5 w-1.5 rounded-full bg-coral-600" /> REC
            </span>
          </div>
          <p className="mt-1 text-xs font-semibold leading-snug">Tell us about a time you worked in a team.</p>
          <p className="mt-1.5 font-mono text-xs text-muted">0:48 left</p>
        </Card>
        <Card side="l" d={500} top="73%" className="float-e -rotate-3">
          <Label>Practice test</Label>
          <p className="text-sm font-bold">7 of 10 correct</p>
          <p className="text-[11px] text-muted">Working shown for every answer</p>
        </Card>

        {/* Right side */}
        <Card side="r" d={440} top="4%" className="float-b rotate-3">
          <Label>Tracker</Label>
          <p className="text-sm font-bold">HSBC</p>
          <span className="mt-1 inline-block rounded-full bg-mint-50 px-2 py-0.5 text-[11px] font-bold text-mint-600">Open now</span>
        </Card>
        <Card side="r" d={500} top="21%" className="float-c -rotate-2">
          <div className="flex items-center justify-between">
            <Label>CV review</Label>
            <span className="rounded bg-sun-50 px-1.5 py-0.5 text-[10px] font-bold text-sun-600">68 / 100</span>
          </div>
          <p className="mt-1 text-xs leading-snug">
            <mark className="rounded bg-coral-50 px-0.5 text-coral-600">Helped run a club</mark> at school
          </p>
          <p className="mt-1 text-[11px] text-muted">Add a number: how many members?</p>
        </Card>
        <Card side="r" d={520} top="39%" className="float-d rotate-2">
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
        <Card side="r" d={515} top="57%" className="float-e -rotate-3">
          <Label>Deadline alert</Label>
          <p className="text-sm font-bold">Closing in 6 days</p>
          <p className="text-[11px] text-muted">An employer you are following</p>
        </Card>
        <Card side="r" d={500} top="74%" className="float-a rotate-2">
          <Label>Practice game</Label>
          <p className="text-sm font-bold">Balloon: 14 pumps</p>
          <p className="text-[11px] text-muted">Like the games employers use</p>
        </Card>
      </div>
    </div>
  );
}
