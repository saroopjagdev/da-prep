"use client";

import { useState } from "react";
import { LOAN, MAX_SALARY, MIN_SALARY, gbp, takeHome, tuitionBorrowed } from "@/lib/earnings";

/** Two columns: what a degree apprentice takes home and borrows, and what a student borrows, over the same number of years. */
export default function UniCalculator() {
  const [salary, setSalary] = useState(24_000);
  const [years, setYears] = useState(3);
  const t = takeHome(salary);
  const borrowed = tuitionBorrowed(years);

  return (
    <div className="space-y-6">
      <div className="card grid gap-5 p-5 sm:grid-cols-2">
        <label className="space-y-2 text-sm font-semibold">
          Apprentice salary a year: {gbp(salary)}
          <input type="range" min={MIN_SALARY} max={MAX_SALARY} step={500} value={salary} onChange={(e) => setSalary(Number(e.target.value))} className="block w-full" />
          <span className="block text-xs font-normal text-muted">Adverts we read ranged from about £16,000 to £26,000 a year.</span>
        </label>
        <label className="space-y-2 text-sm font-semibold">
          Length of the course
          <select value={years} onChange={(e) => setYears(Number(e.target.value))} className="input block w-full">
            {[3, 4, 5].map((y) => (
              <option key={y} value={y}>
                {y} years
              </option>
            ))}
          </select>
          <span className="block text-xs font-normal text-muted">A university degree is usually 3 years. Degree apprenticeships often take longer.</span>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="card space-y-2 p-5" aria-labelledby="app">
          <h2 id="app" className="section-title">Degree apprenticeship</h2>
          <p className="text-3xl font-bold text-brand-700">{gbp(t.net * years)}</p>
          <p className="text-sm text-muted">take-home pay over {years} years at {gbp(salary)} a year, before any pay rise: {gbp(t.net)} a year, {gbp(t.net / 12)} a month.</p>
          <p className="text-sm font-semibold">Tuition borrowed: £0</p>
          <p className="text-xs text-muted">In the adverts we read, the employer funds the degree. Check each advert.</p>
        </section>
        <section className="card space-y-2 p-5" aria-labelledby="uni">
          <h2 id="uni" className="section-title">Full-time university</h2>
          <p className="text-3xl font-bold">{gbp(borrowed)}</p>
          <p className="text-sm text-muted">of Tuition Fee Loan over {years} years ({gbp(LOAN.tuitionPerYear)} a year).</p>
          <p className="text-sm font-semibold">Plus a Maintenance Loan of up to {gbp(LOAN.maintenanceUpTo)} a year</p>
          <p className="text-xs text-muted">The amount depends on where you live and your household income. It is not in the total above, and neither is any part-time work.</p>
        </section>
      </div>

      <section className="card space-y-2 p-5 text-sm" aria-labelledby="how-pay">
        <h2 id="how-pay" className="section-title">How the apprentice figure is worked out</h2>
        <p>
          {gbp(t.gross)} a year, less {gbp(t.tax)} income tax and {gbp(t.ni)} National Insurance, leaves {gbp(t.net)}. This is for someone in England on a standard tax code, with no pension contribution and no student loan. A real payslip will differ.
        </p>
      </section>

      <section className="card space-y-2 p-5 text-sm" aria-labelledby="loans">
        <h2 id="loans" className="section-title">What GOV.UK says about the loans</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>For courses starting from 1 January 2027, you start repaying when you earn over {gbp(LOAN.repayAbove)} a year.</li>
          <li>Interest is currently {LOAN.interestPercent}%, charged from the day the first loan payment is made.</li>
          <li>Loans are written off {LOAN.writeOffYears} years after the April you are first due to repay.</li>
          <li>GOV.UK says the terms and amounts can change.</li>
        </ul>
      </section>
    </div>
  );
}
