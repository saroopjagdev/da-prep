"use client";

import { usePathname } from "next/navigation";

// A template remounts on every navigation, so each page fades in instead of snapping.
// Ordinary pages get a centred content column; the home page lays out its own full-width bands.
export default function Template({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path === "/") return <div className="animate-fade-up">{children}</div>;
  // The tracker is a wide table, so on a large screen it gets the width instead of scrolling sideways in a narrow column.
  const width = path === "/opportunities" ? "max-w-[96rem]" : "max-w-5xl";
  return <div className={`animate-fade-up mx-auto w-full ${width} px-4 py-10 sm:pb-14`}>{children}</div>;
}
