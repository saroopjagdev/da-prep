import type { ReactNode } from "react";

/**
 * The tinted stage every "Four ways" scene plays on: a soft teal gradient with a faint grid, clipped to rounded corners.
 * The scene is decorative (the words beside it carry the meaning), so it is hidden from assistive technology.
 */
export default function VisualFrame({ children, label = "Example" }: { children: ReactNode; label?: string }) {
  return (
    <div
      aria-hidden
      className="relative flex min-h-[400px] items-center justify-center overflow-hidden rounded-3xl border border-brand-100 p-5 sm:min-h-[460px] sm:p-8"
      style={{
        background:
          "radial-gradient(70% 60% at 15% 10%, rgba(56,200,205,0.35), transparent 70%), radial-gradient(60% 55% at 90% 90%, rgba(0,126,130,0.28), transparent 70%), linear-gradient(135deg, #e6f2f2, #d3ecec)",
      }}
    >
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage: "linear-gradient(rgba(0,126,130,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(0,126,130,0.07) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
          WebkitMaskImage: "radial-gradient(ellipse at center, #000 30%, transparent 80%)",
          maskImage: "radial-gradient(ellipse at center, #000 30%, transparent 80%)",
        }}
      />
      <div className="relative w-full max-w-[460px]">{children}</div>
      <span className="absolute bottom-3 left-4 rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted">{label}</span>
    </div>
  );
}

/** A small pointer arrow that sits next to a label tag, like a collaborator's cursor. */
export function Cursor({ className = "", tag, style }: { className?: string; tag?: string; style?: React.CSSProperties }) {
  return (
    <div className={`absolute z-20 ${className}`} style={style}>
      <svg width="20" height="22" viewBox="0 0 20 22" fill="none" aria-hidden>
        <path d="M2 2 L2 17 L6.2 13.2 L9.4 20 L12.2 18.8 L9.1 12.2 L15 12 Z" fill="#13334d" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
      {tag && <span className="-mt-1 ml-4 inline-block rounded-md bg-brand-600 px-2 py-0.5 text-[10px] font-bold text-white shadow">{tag}</span>}
    </div>
  );
}
