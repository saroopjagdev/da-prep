"use client";

import { useEffect, useId, useState } from "react";

/** Circular score that counts up from 0 to `value` (out of `max`) when it mounts. */
export default function ScoreRing({
  value,
  max = 100,
  size = 128,
  label,
}: {
  value: number;
  max?: number;
  size?: number;
  label?: string;
}) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const duration = 800;
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      setShown(value * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  const stroke = size / 13;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(shown / max, 1);

  // A ring for "share of behaviours shown" reads as 64% with its caption underneath; a ring for a test score keeps its label inside.
  const percent = Boolean(label && /behaviours/i.test(label));
  const gradient = useId();
  const spoken = percent ? `${value} percent of behaviours shown` : `${value} out of ${max}`;

  const ring = (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={spoken}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#35b3b8" />
            <stop offset="100%" stopColor="#007e82" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e1f0f0" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${gradient})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
        <span className="font-bold leading-none tracking-tight tabular-nums text-navy" style={{ fontSize: size * (percent ? 0.27 : 0.3) }}>
          {Math.round(shown)}
          {percent && <span className="font-semibold text-brand-600" style={{ fontSize: size * 0.15 }}>%</span>}
        </span>
        {label && !percent && <span className="text-xs text-muted">{label}</span>}
      </div>
    </div>
  );
  if (!percent) return ring;
  return (
    <div className="flex shrink-0 flex-col items-center gap-1.5">
      {ring}
      <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">behaviours shown</span>
    </div>
  );
}
