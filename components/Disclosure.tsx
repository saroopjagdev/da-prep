import type { ReactNode } from "react";

/** A collapsed block: a short title you can scan, with the full text one click away. Works in server and client pages. */
export default function Disclosure({ title, children, open = false }: { title: ReactNode; children: ReactNode; open?: boolean }) {
  return (
    <details className="group rounded-xl border border-line bg-white shadow-[0_1px_2px_rgba(19,51,77,0.04)]" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold">
        <span>{title}</span>
        <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-180">
          ⌄
        </span>
      </summary>
      <div className="space-y-2 border-t border-line px-4 py-3 text-sm">{children}</div>
    </details>
  );
}
