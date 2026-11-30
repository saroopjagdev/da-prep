import Link from "next/link";
import { FIRMS } from "@/lib/firms";
import { isFinanceFirm } from "@/lib/firms/context";

const LINKS = [
  { href: "/sectors/finance/calendar", title: "Finance season calendar", body: "When banks and accountancy firms opened and closed." },
  { href: "/sectors/finance/myths", title: "Myths, checked", body: "Grades, fees, pay, degrees and AI: what is true." },
  { href: "/employers", title: "Bank mock processes", body: "Goldman Sachs, J.P. Morgan, Morgan Stanley and more, stage by stage." },
  { href: "/interview", title: "Finance interview practice", body: "Commercial awareness, technical and ethics questions." },
];

export default function FinanceSection() {
  const banks = FIRMS.filter(isFinanceFirm);
  const accountancy = FIRMS.filter((f) => /professional services/i.test(f.sector));
  const chip = (f: (typeof FIRMS)[number]) => (
    <li key={f.slug}>
      <Link href={`/employers/${f.slug}`} className="chip">
        {f.name}
      </Link>
    </li>
  );
  return (
    <section className="space-y-6" aria-labelledby="finance-resources">
      <h2 id="finance-resources" className="text-xl font-semibold">
        Finance resources
      </h2>
  <ul className="grid gap-3 sm:grid-cols-2">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="card block h-full space-y-1 p-4 hover:border-brand-500">
                <span className="font-semibold">{l.title}</span>
                <span className="block text-sm text-muted">{l.body}</span>
              </Link>
            </li>
          ))}
        </ul>

        <section className="space-y-2">
          <h3 className="font-semibold">Banks, insurers and regulators</h3>
          <ul className="flex flex-wrap gap-2">{banks.map(chip)}</ul>
        </section>

        <section className="space-y-2">
          <h3 className="font-semibold">Accountancy and professional services</h3>
          <ul className="flex flex-wrap gap-2">{accountancy.map(chip)}</ul>
        </section>

    </section>
  );
}
