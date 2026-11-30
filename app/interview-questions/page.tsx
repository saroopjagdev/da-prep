import Link from "next/link";
import Disclosure from "@/components/Disclosure";
import JsonLd from "@/components/JsonLd";
import { allQuestions, questionsByType, topCompetencies } from "@/lib/question-hub";
import { articleLd, breadcrumbLd } from "@/lib/seo";
import { pageMeta } from "@/lib/site";
import { FIRMS } from "@/lib/firms";

const latest = FIRMS.filter((f) => f.questions.length > 0).map((f) => f.lastVerified).sort().at(-1) ?? "2026-11-20";
const total = allQuestions().length;
const firmsWithQuestions = new Set(allQuestions().map((q) => q.slug)).size;

export const metadata = pageMeta({
  title: "Degree apprenticeship interview questions reported by candidates",
  description: `${total} interview questions reported by candidates and prep sites across ${firmsWithQuestions} degree apprenticeship employers, grouped by type, each with its source and how many reports back it.`,
  path: "/interview-questions",
});

export default function InterviewQuestions() {
  const groups = questionsByType();
  const competencies = topCompetencies(6);
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <JsonLd
        data={[
          breadcrumbLd([
            { name: "Home", path: "/" },
            { name: "Interview questions", path: "/interview-questions" },
          ]),
          articleLd({ headline: "Degree apprenticeship interview questions reported by candidates", description: `${total} reported questions across ${firmsWithQuestions} employers`, path: "/interview-questions", dateModified: latest }),
        ]}
      />
      <div className="space-y-3">
        <h1 className="page-title">Interview questions candidates report</h1>
        <p className="lead">
          {total} questions from {firmsWithQuestions} employers, by type. Use them to see what to prepare for, not as a guarantee of what you will be asked.
        </p>
        <p className="text-sm text-muted">Most common themes: {competencies.map((c) => c.name.toLowerCase()).join(", ")}.</p>
      </div>

      <div className="space-y-2">
        {groups.map((g, i) => (
          <Disclosure key={g.type} open={i === 0} title={`${g.label} (${g.items.length})`}>
            <ul className="divide-y divide-line">
              {g.items.map((q) => (
                <li key={`${q.slug}-${q.question}`} className="py-2.5 first:pt-0 last:pb-0">
                  <p>{q.question}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    <Link href={`/employers/${q.slug}`} className="font-semibold underline">
                      {q.firm}
                    </Link>
                    {" · "}
                    {q.stage}
                  </p>
                </li>
              ))}
            </ul>
          </Disclosure>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/interview" className="btn btn-primary">
          Practise a mock interview
        </Link>
        <Link href="/learn/degree-apprenticeship-interview-questions" className="btn btn-secondary">
          Interview questions guide
        </Link>
        <Link href="/learn/video-interview-tips-hirevue" className="btn btn-secondary">
          Video interview tips
        </Link>
      </div>
    </div>
  );
}
