// The arithmetic behind the "degree apprenticeship vs university" calculator. Every figure is from GOV.UK, read on 13 December 2026:
// income tax and National Insurance for 2026 to 2027 (England, category A), and the student loan figures for courses starting on or
// after 1 January 2027. The pages give no repayment percentage for the new loans, so none is used here: the calculator shows what is
// borrowed and when repayment starts, not a repayment forecast.

export const TAX = { allowance: 12_570, basicLimit: 50_270, basicRate: 0.2, higherRate: 0.4 } as const;
/** National Insurance: 8% from £242 a week to £967 a week, 2% above that (the guide uses £242 x 52 = £12,584). */
export const NI = { threshold: 242 * 52, upper: 967 * 52, rate: 0.08, rateAbove: 0.02 } as const;

export const LOAN = {
  /** Tuition Fee Loan for a standard full-time year (per 120 credits). */
  tuitionPerYear: 9_790,
  /** The most Maintenance Loan for a course year; the amount depends on where you live and your household income. */
  maintenanceUpTo: 15_415,
  repayAbove: 25_000,
  writeOffYears: 40,
  interestPercent: 4.1,
} as const;

export const SOURCES = {
  tax: "https://www.gov.uk/income-tax-rates",
  ni: "https://www.gov.uk/national-insurance-rates-letters",
  loans: "https://www.gov.uk/student-finance-on-or-after-1-january-2027",
} as const;

export const MIN_SALARY = 12_000;
export const MAX_SALARY = 50_000;

export type TakeHome = { gross: number; tax: number; ni: number; net: number };

/** Yearly pay after income tax and National Insurance, for someone in England with a standard tax code, no pension and no student loan. */
export function takeHome(gross: number): TakeHome {
  const g = Math.max(0, Math.min(gross, 125_000));
  const basic = Math.max(0, Math.min(g, TAX.basicLimit) - TAX.allowance);
  const higher = Math.max(0, g - TAX.basicLimit);
  const tax = basic * TAX.basicRate + higher * TAX.higherRate;
  const mid = Math.max(0, Math.min(g, NI.upper) - NI.threshold);
  const above = Math.max(0, g - NI.upper);
  const ni = mid * NI.rate + above * NI.rateAbove;
  return { gross: g, tax: round(tax), ni: round(ni), net: round(g - tax - ni) };
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Tuition Fee Loan taken over a course of `years` standard years. */
export const tuitionBorrowed = (years: number) => years * LOAN.tuitionPerYear;

export const gbp = (n: number) => `£${Math.round(n).toLocaleString("en-GB")}`;
