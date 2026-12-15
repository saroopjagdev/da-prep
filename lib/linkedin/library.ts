// Evergreen posts for the LinkedIn Page, written once and reviewed by a person. The job only picks one, it never writes
// one: no AI is used when posting. Keep every claim to things that stay true for months, and leave out numbers that go
// stale. Each post links to one page, with a tag so the funnel shows which post brings sign-ups.

export type Explainer = { id: string; text: string; path: string };

export const EXPLAINERS: Explainer[] = [
  {
    id: "apply-to-both",
    path: "/opportunities",
    text: [
      "You can apply to university and for degree apprenticeships in the same year.",
      "",
      "One does not rule out the other. Many students keep both routes open and decide when the offers arrive. UCAS research found that many parents and carers do not know this, so if you advise a student, it is worth saying out loud.",
      "",
      "Every employer's dates in one place:",
    ].join("\n"),
  },
  {
    id: "degree-plus-job",
    path: "/how-employers-recruit",
    text: [
      "A degree apprenticeship is a job with a degree built in.",
      "",
      "You work for an employer, you are paid a salary, and you study part-time towards a bachelor's degree (Level 6). The student pays no tuition fees.",
      "",
      "How the employers recruit, stage by stage:",
    ].join("\n"),
  },
  {
    id: "no-single-deadline",
    path: "/opportunities",
    text: [
      "Degree apprenticeship employers do not share one deadline.",
      "",
      "Some open early in the autumn, some later, and a few recruit on a rolling basis all year. Miss a date and you wait a year. That is why we keep every employer's dates in one list, each with the day we last checked it:",
    ].join("\n"),
  },
  {
    id: "rolling-apply-early",
    path: "/opportunities",
    text: [
      "\"Rolling\" recruitment means the employer reads applications as they arrive and closes when the places are full.",
      "",
      "There is no date to aim for, so the advice is simple: if an employer you like recruits this way, apply early. We mark which employers do:",
    ].join("\n"),
  },
  {
    id: "online-tests",
    path: "/opportunities",
    text: [
      "Many degree apprenticeship employers put timed online tests before any interview: numerical, verbal, situational judgement.",
      "",
      "They reward practice more than people expect. Practice versions of the common test types, and each employer's process, are on Level6:",
    ].join("\n"),
  },
  {
    id: "calendar",
    path: "/calendar",
    text: [
      "Put every degree apprenticeship opening and closing date in your phone's calendar.",
      "",
      "One subscription, and it updates by itself when an employer changes a date. No account needed:",
    ].join("\n"),
  },
  {
    id: "for-parents",
    path: "/schools",
    text: [
      "For parents: a degree apprenticeship is a real degree, your child earns a salary while studying, and they pay no tuition fees.",
      "",
      "Applications usually go to the employer, not through UCAS, so dates are easy to miss. We list them in one place, and there is a guide written for parents:",
    ].join("\n"),
  },
  {
    id: "for-teachers",
    path: "/schools",
    text: [
      "For teachers and careers leads: we have put short lessons, a printable deadline list and a parents' guide on one page you can share with a sixth form.",
      "",
      "Students need nothing installed:",
    ].join("\n"),
  },
  {
    id: "money-compare",
    path: "/calculator",
    text: [
      "Apprenticeship pay against university costs: how do they compare over your first years?",
      "",
      "Our calculator uses GOV.UK figures for tax, National Insurance and student loan repayments, and lets you enter your own numbers:",
    ].join("\n"),
  },
];

const TAGS = "#DegreeApprenticeships #Apprenticeships #SchoolLeavers #CareersAdvice";

/** The library entry for a slot number (wraps round), as a ready-to-post text with its tagged link. */
export function explainerText(slot: number, siteUrl: string): { id: string; text: string; link: string } {
  const e = EXPLAINERS[((slot % EXPLAINERS.length) + EXPLAINERS.length) % EXPLAINERS.length];
  const link = `${siteUrl}${e.path}?utm_source=linkedin&utm_campaign=explainer&utm_content=${e.id}`;
  return { id: e.id, link, text: [e.text, link, "", TAGS].join("\n") };
}
