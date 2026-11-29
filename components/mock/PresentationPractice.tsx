"use client";

import { useMemo, useState } from "react";
import MockRunner from "@/components/mock/MockRunner";
import { ASSESSOR_QUESTIONS, PRESENTATION_BRIEFS } from "@/lib/mockprocess/cases";
import type { MockProcess } from "@/lib/mockprocess/types";

const PREP = [
  { label: "5 minutes", seconds: 300 },
  { label: "10 minutes", seconds: 600 },
  { label: "15 minutes", seconds: 900 },
];
const TALK = [
  { label: "3 minutes", seconds: 180 },
  { label: "5 minutes", seconds: 300 },
  { label: "7 minutes", seconds: 420 },
];

function build(brief: number, prep: number, talk: number): MockProcess {
  return {
    firm: "presentation-practice",
    title: "Presentation practice",
    confidence: "multiple-candidate-reports",
    standalone: true,
    framework: { name: "What assessors look for in a presentation", items: ["A clear message", "Keeping to time", "Thinking and delivering under pressure", "Responding to questions"] },
    stages: [
      {
        kind: "info",
        name: "How a presentation exercise works",
        summary: "You are given a topic, time to prepare and a few minutes to present, usually to one or two assessors who then ask you questions. They watch how clearly you communicate, how you manage your time and how you respond to questions under pressure.",
        tips: [
          "Open with your main message in one sentence, then give two or three points that support it.",
          "Practise to the time you are given. Finishing neatly is part of the exercise.",
          "Expect questions afterwards. Answer the question you were asked, give your reasons, and be honest about weak points.",
          "Stay calm: you are marked on how you think and deliver, not on having perfect slides.",
        ],
      },
      {
        kind: "qa",
        name: "Presentation",
        mode: "exercise",
        intro: "Read the brief, prepare, then give your presentation aloud or type it as if you were speaking it.",
        prepSeconds: prep,
        answerSeconds: talk,
        retakes: 0,
        prompts: [{ text: PRESENTATION_BRIEFS[brief] }],
      },
      {
        kind: "qa",
        name: "Questions from the assessors",
        mode: "exercise",
        intro: "Assessors usually ask questions after a presentation. Answer directly and give your reasons.",
        prepSeconds: 0,
        answerSeconds: 120,
        retakes: 0,
        prompts: [0, 1].map((k) => ({ text: ASSESSOR_QUESTIONS[(brief + k) % ASSESSOR_QUESTIONS.length] })),
      },
    ],
    notes: ["The briefs are original practice topics. Employers set their own topic and length, some in advance and some on the day, so check your invitation."],
  };
}

/** Choose a brief and your timings, then run a presentation exercise: prepare, deliver, answer assessor questions. */
export default function PresentationPractice() {
  const [brief, setBrief] = useState(0);
  const [prep, setPrep] = useState(1);
  const [talk, setTalk] = useState(1);
  const [started, setStarted] = useState(false);
  const mock = useMemo(() => build(brief, PREP[prep].seconds, TALK[talk].seconds), [brief, prep, talk]);

  if (started) return <MockRunner mock={mock} firmName="Presentation practice" tests={{}} />;
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="page-title">Presentation practice</h1>
      <p className="lead">About 15 of the 42 employers we researched ask for a presentation at their assessment centre. Choose a brief, set your timings, then prepare, present and answer questions from the assessors.</p>
      <fieldset className="space-y-2">
        <legend className="label">Choose a brief</legend>
        {PRESENTATION_BRIEFS.map((b, i) => (
          <label key={b} className={`card flex cursor-pointer gap-3 p-3 text-sm ${brief === i ? "ring-2 ring-brand-500" : ""}`}>
            <input type="radio" name="brief" checked={brief === i} onChange={() => setBrief(i)} className="mt-1 accent-brand-600" />
            <span>{b}</span>
          </label>
        ))}
        <button type="button" className="btn btn-secondary" onClick={() => setBrief(Math.floor(Math.random() * PRESENTATION_BRIEFS.length))}>
          Surprise me
        </button>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Time to prepare
          <select className="input mt-1" value={prep} onChange={(e) => setPrep(Number(e.target.value))}>
            {PREP.map((p, i) => (
              <option key={p.label} value={i}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Time to present
          <select className="input mt-1" value={talk} onChange={(e) => setTalk(Number(e.target.value))}>
            {TALK.map((p, i) => (
              <option key={p.label} value={i}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <button type="button" className="btn btn-primary" onClick={() => setStarted(true)}>
        Start presentation practice
      </button>
    </div>
  );
}
