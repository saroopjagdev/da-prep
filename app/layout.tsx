import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import AuthProvider from "@/components/AuthProvider";
import InviteBanner from "@/components/InviteBanner";
import ReferralCapture from "@/components/ReferralCapture";
import { paidOfferOn } from "@/lib/server/referral-rewards";
import BottomNav from "@/components/BottomNav";
import Footer from "@/components/Footer";
import JsonLd from "@/components/JsonLd";
import { RETURNING_HINT_SCRIPT } from "@/lib/home-gate";
import Nav from "@/components/Nav";
import VisitTracker from "@/components/VisitTracker";
import { organizationLd, websiteLd } from "@/lib/seo";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import { Figtree } from "next/font/google";
import "./globals.css";

const body = Figtree({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // Set NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION to the code from Google Search Console to verify ownership.
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } : undefined,
  title: { default: "Level6: prepare for your degree apprenticeship", template: "%s | Level6" },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: "Level6: prepare for your degree apprenticeship",
    description: SITE_DESCRIPTION,
    locale: "en_GB",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: the head script may set data-returning on <html> before React hydrates.
    <html lang="en" className={`${body.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: RETURNING_HINT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col pb-16 text-ink sm:pb-0">
        <JsonLd data={[organizationLd(), websiteLd()]} />
        <a
          href="#main"
          className="sr-only z-50 rounded-xl bg-white px-4 py-2 font-semibold focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <AuthProvider>
          <Nav />
          <InviteBanner paid={paidOfferOn()} />
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
          <BottomNav />
          <VisitTracker />
          <ReferralCapture />
        </AuthProvider>
        <Analytics />
      </body>
    </html>
  );
}
