import JsonLd from "@/components/JsonLd";
import PresentationPractice from "@/components/mock/PresentationPractice";
import RequireAccount from "@/components/RequireAccount";
import { breadcrumbLd } from "@/lib/seo";
import { pageMeta } from "@/lib/site";

export const metadata = pageMeta({
  title: "Presentation practice for assessment centres",
  description: "Practise the presentation exercise used at degree apprenticeship assessment centres: choose a brief, prepare, present, then answer assessors' questions, with marked feedback.",
  path: "/presentation",
});

export default function PresentationPage() {
  return (
    <>
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Presentation practice", path: "/presentation" }])} />
      <RequireAccount
        heading="h2"
        what="practise a presentation"
        preview={
          <section className="mx-auto max-w-xl space-y-2">
            <h1 className="page-title">Presentation practice</h1>
            <p className="text-sm">Choose a brief, prepare, give your presentation, then answer the kind of questions assessors ask. It is marked on a clear message, structure, time and how you respond to questions.</p>
          </section>
        }
      >
        <PresentationPractice />
      </RequireAccount>
    </>
  );
}
