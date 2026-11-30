import type { IndicatorResult } from "@/lib/marking";

/** What a piece of work was marked against: each point, whether it was shown, and the words of the work that show it. */
export default function MarkedList({ items, title, unit = "points" }: { items: IndicatorResult[]; title?: string; unit?: string }) {
  if (!items.length) return null;
  const shown = items.filter((i) => i.status === "shown").length;
  return (
    <div className="rounded-xl border border-line p-3" aria-label={title ?? "What this was marked against"}>
      <p className="text-sm font-semibold">
        {shown} of {items.length} {unit} shown
      </p>
      <ul className="mt-2 space-y-2">
        {items.map((i) => (
          <li key={i.id} className="text-sm">
            <span className={`mr-1.5 font-bold ${i.status === "shown" ? "text-mint-600" : i.status === "partly" ? "text-sun-600" : "text-coral-600"}`} aria-label={i.status === "shown" ? "Shown" : i.status === "partly" ? "Partly shown" : "Not shown"}>
              {i.status === "shown" ? "✓" : i.status === "partly" ? "~" : "✗"}
            </span>
            {i.text}
            {i.evidence && <span className="mt-0.5 block text-xs text-muted">{i.evidence.length > 3 && !/^\d+ (of \d+ )?words$|^None found$/.test(i.evidence) ? <>You wrote: &ldquo;{i.evidence}&rdquo;</> : i.evidence}</span>}
            {!i.verified && <span className="mt-0.5 block text-xs text-muted">We could not find words in your text for this, so it is not counted.</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
