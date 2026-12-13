import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import ShareButton from "@/components/ShareButton";
import UniCalculator from "@/components/UniCalculator";
import { SOURCES } from "@/lib/earnings";
import { breadcrumbLd } from "@/lib/seo";
import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Degree apprenticeship vs university: what you would earn and borrow",
  description: "Move the salary and course length to compare take-home pay on a degree apprenticeship with the tuition loan for a university degree, using GOV.UK's 2026 to 2027 tax figures and student loan rules for 2027 starters.",
  path: "/calculator",
});

export default function CalculatorPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Calculator", path: "/calculator" }])} />
      <div className="space-y-2">
        <h1 className="page-title">Degree apprenticeship or university: what you would earn and borrow</h1>
        <p className="text-muted">
          A degree apprentice is paid while they study and, in the adverts we read, the employer funds the degree. A university student usually takes out a loan for the tuition. Set a salary and a course length to see both sides.
        </p>
        <ShareButton title="Degree apprenticeship vs university calculator" text="What you would earn and borrow on a degree apprenticeship compared with university" label="Share this calculator" />
      </div>
      <UniCalculator />
      <p className="text-xs text-muted">
        Figures read from GOV.UK on 13 December 2026:{" "}
        <a href={SOURCES.tax} className="underline">income tax</a>,{" "}
        <a href={SOURCES.ni} className="underline">National Insurance</a> and{" "}
        <a href={SOURCES.loans} className="underline">student loans for courses starting from 2027</a>. This is an illustration, not financial advice. For the full comparison, including competition, experience and keeping both options open, read{" "}
        <Link href="/learn/degree-apprenticeship-vs-university" className="underline">degree apprenticeship vs university</Link>.
      </p>
    </div>
  );
}
