// Single source of truth for navigation, used by the header, footer and resources hub.

export type NavLink = { href: string; label: string; blurb?: string };
export type NavGroup = { label: string; href: string; links: NavLink[] };

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Employers",
    href: "/opportunities",
    links: [
      { href: "/opportunities", label: "Opportunities tracker", blurb: "Who is open now, opening soon or closed, and your own tracker" },
      { href: "/deadlines", label: "Deadlines", blurb: "One page of who is open and when they close, to print or share" },
      { href: "/calendar", label: "Calendar", blurb: "Every opening and closing date in your phone's calendar" },
      { href: "/employers", label: "Employer guides and mocks", blurb: "Every employer's process, tests and interview, with a mock process to run" },
    ],
  },
  {
    label: "Practise",
    href: "/interview",
    links: [
      { href: "/interview", label: "Mock interview", blurb: "Questions built from a real advert, written or recorded, with marked feedback" },
      { href: "/practice", label: "Tests and games", blurb: "Practice tests, employer-style replicas and the games employers use" },
      { href: "/review", label: "CV and applications", blurb: "Marked feedback on your CV, statement or answers, and a cover letter planner" },
      { href: "/presentation", label: "Presentation practice", blurb: "Prepare, present and answer assessors' questions" },
      { href: "/progress", label: "Progress and stories", blurb: "Your scores, past interviews and reusable STAR examples" },
    ],
  },
  {
    label: "Learn",
    href: "/learn",
    links: [
      { href: "/sectors", label: "Sector guides", blurb: "What changes between tech, engineering, finance and more" },
      { href: "/interview-questions", label: "Reported interview questions", blurb: "Questions candidates report, by employer and type" },
      { href: "/learn", label: "Guides and advice", blurb: "The process, tips, timeline and how employers recruit" },
      { href: "/faq", label: "FAQ", blurb: "Common questions answered" },
    ],
  },
];

/** Everything on the Guides and advice page. The menus link to that page, so these are not listed again there. */
export const RESOURCE_LINKS: NavLink[] = [
  { href: "/calculator", label: "Apprenticeship vs university calculator", blurb: "What you would earn and borrow on each route" },
  { href: "/sectors", label: "Sector guides", blurb: "What changes between tech, engineering, finance and more" },
  { href: "/guide", label: "Process guide", blurb: "What happens at each stage" },
  { href: "/interview-questions", label: "Reported interview questions", blurb: "Questions candidates report, by employer and type" },
  { href: "/how-employers-recruit", label: "How employers recruit", blurb: "What we found across the employers we researched: tests, video interviews, stages" },
  { href: "/tips", label: "Tips", blurb: "Tests, video interviews and assessment centres" },
  { href: "/timeline", label: "Timeline", blurb: "When to do what" },
  { href: "/faq", label: "FAQ", blurb: "Common questions answered" },
];

export const LEGAL_LINKS: NavLink[] = [
  { href: "/pricing", label: "Plans" },
  { href: "/schools", label: "For schools" },
  { href: "/about", label: "About and contact" },
  { href: "/feedback", label: "Feedback" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/accessibility", label: "Accessibility" },
];

// The header: five places, each reached one way. Tracker and Employers go straight to their page (the tracker has its own My tracker
// switch and the employer pages link to their mocks); Practise and Learn each open one short menu.
export type HeaderItem = { label: string; href: string; links?: NavLink[] };
const group = (label: string) => NAV_GROUPS.find((g) => g.label === label)!.links;
export const HEADER_ITEMS: HeaderItem[] = [
  { label: "Tracker", href: "/opportunities" },
  { label: "Employers", href: "/employers" },
  { label: "Practise", href: "/interview", links: group("Practise") },
  { label: "Learn", href: "/learn", links: group("Learn") },
  { label: "Pricing", href: "/pricing" },
];
