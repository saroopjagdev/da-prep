"use client";

import ProInterviewNotice from "@/components/ProInterviewNotice";
import SignInNotice from "@/components/SignInNotice";
import RequireAccount from "@/components/RequireAccount";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import CameraPreview from "@/components/CameraPreview";
import LevelMeter from "@/components/LevelMeter";
import Progress from "@/components/Progress";
import FeedbackAsk from "@/components/FeedbackAsk";
import ScoreRing from "@/components/ScoreRing";
import { speak, stopSpeaking, useDictation } from "@/components/speech";
import DiagPanel from "@/components/DiagPanel";
import MicPicker from "@/components/MicPicker";
import MutedNotice from "@/components/MutedNotice";
import { micSupportProblem, SILENCE_PEAK, useRecorder } from "@/components/useRecorder";
import { postJson, transcribeBlob } from "@/lib/api";
import { track } from "@/lib/funnel";
import { diag } from "@/lib/diag";
import { VIDEO_PRESETS, getPreset, mmss, spoken } from "@/lib/hirevue";
import { analyseDelivery } from "@/lib/delivery";
import { FIRM_GROUPS, type FirmOption } from "@/lib/firms/groups";
import { MAX_QUESTIONS, STAGE_LABEL, STAGES, type ScoreResult, type Stage, type Turn } from "@/lib/interview";
import { bandFor, indicatorShare, rubricNote, type IndicatorResult } from "@/lib/interview-anchors";
import { useSector } from "@/lib/prefs";
import { SECTOR_BY_ID, SECTORS } from "@/lib/sectors";
import { useCollection } from "@/lib/store";
import type { SessionRecord } from "@/lib/types";

type Phase = "setup" | "asking" | "scoring" | "done";
type Mode = "text" | "video";
// Video-style answers are spoken only (no typing), timed like a one-way video interview:
// idle -> thinking (countdown) -> starting -> recording (countdown) -> transcribing -> review.
// "problem" = the microphone couldn't be used at all; "failed" = recorded fine but transcription failed (retryable).
type VState = "idle" | "thinking" | "starting" | "recording" | "transcribing" | "review" | "problem" | "failed";

// Not marked and never sent anywhere: the recording is played back in the browser only.
const PRACTICE_QUESTION = "Practice question: tell us about something you enjoy doing outside school, and why.";

function InterviewInner({
  firms,
  initialFirm,
  initialMode = "text",
}: {
  firms: FirmOption[];
  initialFirm?: string;
  initialMode?: Mode;
}) {
  const sessions = useCollection<SessionRecord>("sessions");
  const { sector, setSector } = useSector();
  const [phase, setPhase] = useState<Phase>("setup");
  const [mode, setMode] = useState<Mode>(initialMode);
  const [readAloud, setReadAloud] = useState(false);
  // Text mode: ask one probing follow-up after each answer, as a real interviewer would.
  const [followUpsOn, setFollowUpsOn] = useState(false);
  const [followUp, setFollowUp] = useState("");
  const [fuAnswer, setFuAnswer] = useState("");
  // Seconds spoken on each scored video answer, in order, for the delivery feedback.
  const [spokenSecs, setSpokenSecs] = useState<number[]>([]);
  const spokenRef = useRef(0);
  const [dictate, setDictate] = useState(false);
  const [jobAd, setJobAd] = useState("");
  const [cv, setCv] = useState("");
  const [firmSlug, setFirmSlug] = useState(initialFirm ?? "");
  const [programme, setProgramme] = useState(0);
  const firm = firms.find((f) => f.slug === firmSlug);
  const firmFields = firm ? { firm: firm.slug, programme } : {};
  const ready = jobAd.trim().length >= 20 || Boolean(firm);
  const [stage, setStage] = useState<Stage>("motivation");
  const [history, setHistory] = useState<Turn[]>([]);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<ScoreResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [presetId, setPresetId] = useState(() => VIDEO_PRESETS.find((p) => p.id === initialFirm)?.id ?? "typical");
  const preset = getPreset(presetId);
  // Video interviews follow the chosen employer's question count; text interviews always have the maximum.
  const total = mode === "video" ? preset.questions : MAX_QUESTIONS;
  const [practice, setPractice] = useState(false);
  const [practiceUrl, setPracticeUrl] = useState("");
  const [retakesLeft, setRetakesLeft] = useState(0);
  const [running, setRunning] = useState(false);
  const [left, setLeft] = useState(0);
  const [vstate, setVstate] = useState<VState>("idle");
  const [heard, setHeard] = useState(false);
  const [silent, setSilent] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [wasMuted, setWasMuted] = useState(false);
  const [micId, setMicId] = useState("");
  const [micRefresh, setMicRefresh] = useState(0);
  const [voiceReady, setVoiceReady] = useState<boolean | null>(null);
  const [supportProblem, setSupportProblem] = useState<string | null>(null);
  const [captionsOn, setCaptionsOn] = useState(false);
  const [captionFinal, setCaptionFinal] = useState("");
  const [captionInterim, setCaptionInterim] = useState("");

  const answerRef = useRef("");
  const blobRef = useRef<Blob | null>(null);
  const timeUpRef = useRef<() => void>(() => {});
  const dictation = useDictation((t) => setAnswer((a) => (a ? `${a} ${t}` : t)));
  // Live on-screen captions while speaking (browser speech recognition). Cosmetic: the marked transcript comes from
  // the recording. Skipped on phones and when a specific microphone is chosen, since it can only use the default.
  const captions = useDictation(
    (t) => setCaptionFinal((c) => (c ? `${c} ${t}` : t)),
    (t) => setCaptionInterim(t),
  );
  const recorder = useRecorder();
  const micTest = useRecorder();

  // Video style needs a secure page (https or localhost) and a server that can transcribe. Check both up front.
  useEffect(() => {
    if (mode !== "video") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupportProblem(micSupportProblem());
    fetch("/api/transcribe")
      .then((r) => r.json())
      .then((d: { configured?: boolean }) => setVoiceReady(Boolean(d.configured)))
      .catch(() => setVoiceReady(null));
  }, [mode]);

  useEffect(() => {
    answerRef.current = answer;
  }, [answer]);

  // Read each new question aloud when enabled.
  useEffect(() => {
    if (phase === "asking" && readAloud && question) speak(question);
    return () => stopSpeaking();
  }, [phase, readAloud, question]);

  // Video-style countdowns: thinking time, then answer time. When either runs out, move on automatically.
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setLeft((l) => l - 1), 1000);
    return () => clearInterval(id);
  }, [running]);
  useEffect(() => {
    if (running && left <= 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setRunning(false);
      timeUpRef.current();
    }
  }, [running, left]);

  // Each new video question (and each re-record) starts with the thinking countdown, as in a real one-way interview.
  useEffect(() => {
    if (phase !== "asking" || mode !== "video" || vstate !== "idle" || !question) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVstate("thinking");
    setLeft(preset.thinkSeconds);
    setRunning(true);
  }, [phase, mode, vstate, question, preset.thinkSeconds]);

  // Note once the microphone has picked up real sound, so we can warn if it never does.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (vstate === "recording" && recorder.level > 0.06) setHeard(true);
  }, [vstate, recorder.level]);

  async function fetchQuestion(h: Turn[], ad = jobAd) {
    const { question } = await postJson<{ question: string }>("/api/interview/next", {
      jobAd: ad,
      cv: cv || undefined,
      stage,
      sector: sector ?? undefined,
      history: h,
      ...firmFields,
    });
    return question;
  }

  function resetTimer() {
    setRunning(false);
    setLeft(0);
    setVstate("idle");
    setHeard(false);
    setSilent(false);
    setQuiet(false);
    setCaptionFinal("");
    setCaptionInterim("");
    blobRef.current = null;
  }

  /** Video style opens with an unmarked practice question, as HireVue does. */
  function beginPractice() {
    void micTest.stop();
    setError("");
    setPractice(true);
    setPracticeUrl("");
    setHistory([]);
    setQuestion(PRACTICE_QUESTION);
    setAnswer("");
    resetTimer();
    setPhase("asking");
  }

  /** adOverride lets the quick start use a sample advert without waiting for state to update. */
  async function start(adOverride?: string) {
    void micTest.stop();
    void recorder.stop();
    setBusy(true);
    setError("");
    try {
      const q = await fetchQuestion([], adOverride);
      setPractice(false);
      setPracticeUrl("");
      setFollowUp("");
      setFuAnswer("");
      setSpokenSecs([]);
      setHistory([]);
      setQuestion(q);
      setAnswer("");
      setRetakesLeft(preset.retakes);
      resetTimer();
      setPhase("asking");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function submitAnswer() {
    if (busy) return;
    dictation.stop();
    setRunning(false);
    setError("");
    // First press in text mode with follow-ups on: fetch one follow-up question and wait for its answer.
    if (followUpsOn && mode !== "video" && !practice && !followUp && answerRef.current.trim().length >= 5) {
      setBusy(true);
      try {
        const { question: fu } = await postJson<{ question: string }>("/api/interview/followup", {
          jobAd,
          stage,
          sector: sector ?? undefined,
          question,
          answer: answerRef.current.trim(),
          ...firmFields,
        });
        setFollowUp(fu);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(false);
      }
      return;
    }
    const base = answerRef.current.trim() || "(no answer given)";
    const full = followUp
      ? `${base}\n\nFollow-up question: ${followUp}\nFollow-up answer: ${fuAnswer.trim() || "(no answer given)"}`.slice(0, 4000)
      : base;
    const h = [...history, { question, answer: full }];
    const secs = mode === "video" ? [...spokenSecs, spokenRef.current] : spokenSecs;
    setBusy(true);
    try {
      if (h.length >= total) {
        setPhase("scoring");
        const r = await postJson<ScoreResult>("/api/interview/score", { jobAd, stage, turns: h, ...firmFields });
        setResult(r);
        setHistory(h);
        setSpokenSecs(secs);
        if (sessions.items.length === 0) track("first_mock");
        sessions.update((prev) => [
          {
            id: crypto.randomUUID(),
            date: new Date().toISOString(),
            stage,
            mode,
            overall: Math.round(r.overall),
            summary: r.summary,
            jobSnippet: (jobAd.trim() || (firm ? `${firm.name}: ${firm.programmes[programme] ?? ""}` : "")).slice(0, 80),
            turns: h.map((t, i) => ({
              ...t,
              score: r.turns[i].score,
              feedback: r.turns[i].feedback,
              betterAnswer: r.turns[i].betterAnswer,
              star: r.turns[i].star,
            })),
            strengths: r.strengths,
            improvements: r.improvements,
            rubric: r.rubric,
            nextSteps: r.nextSteps,
            firm: firm?.slug,
          },
          ...prev,
        ]);
        setPhase("done");
      } else {
        const q = await fetchQuestion(h);
        setHistory(h);
        setSpokenSecs(secs);
        setQuestion(q);
        setAnswer("");
        setFollowUp("");
        setFuAnswer("");
        setRetakesLeft(preset.retakes);
        resetTimer();
      }
    } catch (e) {
      setError((e as Error).message);
      setPhase("asking");
    } finally {
      setBusy(false);
    }
  }

  async function beginTimed() {
    setError("");
    setHeard(false);
    setSilent(false);
    setQuiet(false);
    setAnswer("");
    setCaptionFinal("");
    setCaptionInterim("");
    blobRef.current = null;
    stopSpeaking(); // don't let the read-aloud question bleed into the recording
    diag("answer-begin", { question: history.length + 1, captions: captionsOn });
    setVstate("starting");
    const ok = await recorder.start(micId || undefined);
    if (!ok) {
      // Voice-only: if the microphone can't start, say why and how to fix it. There is no typing route.
      setVstate("problem");
      return;
    }
    setMicRefresh((n) => n + 1); // device names are available now that permission is granted
    setLeft(preset.answerSeconds);
    setRunning(true);
    setVstate("recording");
    const phone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (captionsOn && captions.supported && !micId && !phone) captions.start();
  }

  /** Send a finished recording for transcription. A failure keeps the recording so it can be retried. */
  async function transcribeRecording() {
    const blob = blobRef.current;
    setError("");
    if (!blob || blob.size === 0) {
      setAnswer("");
      setSilent(true);
      setVstate("review");
      return;
    }
    setVstate("transcribing");
    try {
      const text = await transcribeBlob(blob);
      setAnswer(text);
      // "Heard" means we got words back. The meter only words the message, since it can't run in a background tab.
      setSilent(!text.trim());
      diag("transcript", { chars: text.trim().length, heard: Boolean(text.trim()) });
      setVstate("review");
    } catch (e) {
      setError((e as Error).message);
      setVstate("failed");
    }
  }

  /** End the video-style answer: stop recording, then transcribe it. */
  async function finishVideoAnswer() {
    if (vstate !== "recording") return;
    diag("answer-finish", { secondsLeft: left, systemMuted: recorder.muted });
    spokenRef.current = Math.max(0, preset.answerSeconds - left);
    setWasMuted(recorder.muted);
    setRunning(false);
    captions.stop();
    setVstate("transcribing");
    const { blob, peak } = await recorder.stop();
    blobRef.current = blob;
    setQuiet(peak < SILENCE_PEAK);
    if (practice) {
      // Practice answers are only played back here, never transcribed or marked.
      if (practiceUrl) URL.revokeObjectURL(practiceUrl);
      setPracticeUrl(blob && blob.size ? URL.createObjectURL(blob) : "");
      setSilent(!blob || blob.size === 0 || peak < SILENCE_PEAK);
      setVstate("review");
      return;
    }
    await transcribeRecording();
  }

  useEffect(() => {
    timeUpRef.current = () => {
      if (vstate === "thinking") void beginTimed();
      else void finishVideoAnswer();
    };
  });

  /**
   * Another go at the same question. `technical` is for when nothing usable was captured (mic problem, silence,
   * failed upload): that never uses up one of the employer's re-records. Otherwise it spends one.
   */
  function recordAgain(technical = true) {
    if (!technical && !practice) setRetakesLeft((n) => Math.max(0, n - 1));
    setError("");
    setAnswer("");
    resetTimer();
  }

  function switchToText() {
    setError("");
    setAnswer("");
    resetTimer();
    setMode("text");
  }

  function reset() {
    setPractice(false);
    if (practiceUrl) URL.revokeObjectURL(practiceUrl);
    setPracticeUrl("");
    setPhase("setup");
    setHistory([]);
    setResult(null);
    setQuestion("");
    setAnswer("");
    setFollowUp("");
    setFuAnswer("");
    setSpokenSecs([]);
    resetTimer();
    void recorder.stop();
  }

  const errorBox = error && (
    <div role="alert" className="space-y-1 callout bg-coral-50 text-coral-600">
      <p>{error}</p>
      {/part of Pro|free mock interview/.test(error) && (
        <Link href="/pricing" className="underline">
          See Pro
        </Link>
      )}
      {/Sign in/.test(error) && (
        <Link href="/login" className="underline">
          Sign in
        </Link>
      )}
    </div>
  );

  if (phase === "setup") {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="space-y-2">
          <h1 className="page-title">Mock interview</h1>
          <p className="lead">Pick an employer from our guides or paste a real advert, and get questions built around that role.</p>
        </div>
        <SignInNotice what="the mock interview" />
        <ProInterviewNotice />
        {!jobAd.trim() && !firmSlug && (
          <section className="card flex flex-wrap items-center justify-between gap-3 border-brand-600 p-5" aria-label="Quick start">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Short on time? Try one question now</p>
              <p className="text-sm text-muted">
                We use a sample {SECTOR_BY_ID[sector ?? "business"].name.toLowerCase()} advert and ask a typical first interview question. Set up your own role afterwards.
              </p>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={() => {
                const ad = SECTOR_BY_ID[sector ?? "business"].sampleAd;
                setJobAd(ad);
                void start(ad);
              }}
            >
              {busy ? "Preparing your question..." : "Start with a sample question"}
            </button>
          </section>
        )}
        <div className="card space-y-5 p-6">
          <div className="space-y-2">
            <p className="label">
              Sector <span className="font-normal text-muted">(shapes the questions)</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {SECTORS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={sector === s.id}
                  onClick={() => setSector(sector === s.id ? null : s.id)}
                  className={`chip ${sector === s.id ? "chip-active" : ""}`}
                >
                  {s.name}
                </button>
              ))}
            </div>
            {sector && (
              <button
                type="button"
                onClick={() => setJobAd(SECTOR_BY_ID[sector].sampleAd)}
                className="text-sm font-semibold text-brand-600 underline"
              >
                No advert handy? Use a sample {SECTOR_BY_ID[sector].name.toLowerCase()} advert
              </button>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="label block">
              Employer <span className="font-normal text-muted">(optional)</span>
              <select
                className="input mt-1.5 font-normal"
                value={firmSlug}
                onChange={(e) => {
                  setFirmSlug(e.target.value);
                  setProgramme(0);
                  if (VIDEO_PRESETS.some((p) => p.id === e.target.value)) setPresetId(e.target.value);
                }}
              >
                <option value="">No specific employer (use the advert)</option>
                {FIRM_GROUPS.map(([g, label]) => (
                  <optgroup key={g} label={label}>
                    {firms.filter((f) => f.group === g).map((f) => (
                      <option key={f.slug} value={f.slug}>
                        {f.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            {firm && firm.programmes.length > 0 && (
              <label className="label block">
                Programme
                <select className="input mt-1.5 font-normal" value={programme} onChange={(e) => setProgramme(Number(e.target.value))}>
                  {firm.programmes.map((p, i) => (
                    <option key={i} value={i}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {firm && (
            <p className="text-sm text-muted">
              Questions and marking will use our research on {firm.name}: its programme, values, process and reported
              questions.{" "}
              <Link href={`/employers/${firm.slug}`} className="underline">
                Read the {firm.name} guide
              </Link>
            </p>
          )}
          <label className="label">
            Job advert {firm && <span className="font-normal text-muted">(optional when you pick an employer)</span>}
            <textarea
              className="input mt-1.5 h-40 font-normal"
              placeholder="Paste the degree apprenticeship job advert here"
              value={jobAd}
              onChange={(e) => setJobAd(e.target.value)}
              maxLength={6000}
            />
          </label>
          <label className="label">
            CV or personal statement <span className="font-normal text-muted">(optional)</span>
            <textarea
              className="input mt-1.5 h-28 font-normal"
              value={cv}
              onChange={(e) => setCv(e.target.value)}
              maxLength={6000}
            />
          </label>
          <p className="text-xs text-muted">
            Don&apos;t include your address, phone number or other personal details. Text is sent to an AI service to
            generate questions and feedback.
          </p>

          <div className="space-y-2">
            <p className="label">Interview type</p>
            <div className="flex flex-wrap gap-2">
              {STAGES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStage(s)}
                  aria-pressed={stage === s}
                  className={`chip ${stage === s ? "chip-active" : ""}`}
                >
                  {STAGE_LABEL[s]}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="label">Format</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ["text", "Typed answers", "No microphone needed. Write and edit your answers: good for first drafts and interviews that are not recorded."],
                  ["video", "Recorded video interview", "Speak your answers with timed thinking and answer time, like a real HireVue-style interview."],
                ] as const
              ).map(([m, title, blurb]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  aria-pressed={mode === m}
                  className={`rounded-lg border p-4 text-left transition-all ${
                    mode === m
                      ? "border-brand-500 bg-brand-50 ring-1 ring-brand-500"
                      : "border-line bg-white hover:border-brand-100"
                  }`}
                >
                  <span className="font-bold">{title}</span>
                  <span className="block text-sm text-muted">{blurb}</span>
                </button>
              ))}
            </div>
          </div>

          {mode === "video" && (
            <div className="space-y-4 rounded-lg border border-line p-4">
              <label className="label block">
                Interview settings
                <select className="input mt-1.5 font-normal" value={presetId} onChange={(e) => setPresetId(e.target.value)}>
                  {VIDEO_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}: {p.questions} questions, {mmss(p.thinkSeconds)} to think, {mmss(p.answerSeconds)} to answer
                    </option>
                  ))}
                </select>
              </label>
              <p className="text-sm text-muted">
                {preset.note}{" "}
                {preset.retakes > 0 ? `${preset.retakes} re-record${preset.retakes > 1 ? "s" : ""} per question.` : "No re-records on the marked questions."}{" "}
                You start with an unmarked practice question you can repeat as often as you like. Employers set these
                themselves, so check your own invitation.
              </p>
              <p className="label">Microphone check</p>
              <p className="text-sm text-muted">
                Video style is spoken only, like a real recorded interview. Your voice is recorded while you answer and
                transcribed so it can be marked. Your recording is sent to OpenAI to be transcribed and is not stored by
                this site.
              </p>
              <ul className="space-y-1 rounded-md border border-line bg-soft p-3 text-sm" aria-label="What happens to your recording">
                <li>
                  <strong>Camera:</strong> the picture stays on your device. It is never recorded or uploaded.
                </li>
                <li>
                  <strong>Voice:</strong> sent once to be turned into text, then discarded. We keep only the transcript you confirm.
                </li>
                <li>
                  <strong>Nothing to delete:</strong> there is no recording on our side, and you can ask to delete your other data at any time.{" "}
                  <Link href="/privacy" className="underline">
                    Privacy notice
                  </Link>
                </li>
              </ul>
              {supportProblem && (
                <p role="alert" className="callout bg-coral-50 text-coral-600">
                  {supportProblem}
                </p>
              )}
              {voiceReady === false && (
                <p role="alert" className="callout bg-coral-50 text-coral-600">
                  Voice transcription isn&apos;t set up on this server (no OpenAI key found), so video style can&apos;t mark
                  spoken answers yet.
                </p>
              )}
              <MicPicker value={micId} onChange={setMicId} refreshKey={micRefresh} />
              {captions.supported && (
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1 accent-brand-600"
                    checked={captionsOn}
                    onChange={(e) => setCaptionsOn(e.target.checked)}
                  />
                  <span>
                    Show live captions while I speak <span className="text-muted">(experimental, uses your browser&apos;s speech service)</span>
                  </span>
                </label>
              )}
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={async () => {
                    if (micTest.state === "recording") {
                      void micTest.stop();
                    } else if (await micTest.start(micId || undefined)) {
                      setMicRefresh((n) => n + 1);
                    }
                  }}
                >
                  {micTest.state === "recording" ? "Stop test" : "Test microphone"}
                </button>
                <LevelMeter level={micTest.level} active={micTest.state === "recording"} />
              </div>
              {micTest.state === "recording" && (
                <div className="space-y-1 text-sm text-muted">
                  {micTest.deviceLabel && (
                    <p>
                      Using: <strong className="text-ink">{micTest.deviceLabel}</strong>
                    </p>
                  )}
                  <p>Say a sentence. The bars should move as you speak. If they don&apos;t, pick a different microphone above.</p>
                </div>
              )}
              {micTest.error && (
                <p role="alert" className="text-sm text-coral-600">
                  {micTest.error}
                </p>
              )}
              {micTest.state === "recording" && micTest.muted && <MutedNotice />}
              <DiagPanel />
            </div>
          )}

          <div className="space-y-2 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="accent-brand-600" checked={readAloud} onChange={(e) => setReadAloud(e.target.checked)} />
              Read questions aloud
            </label>
            {mode === "text" && (
              <>
                <label className="flex items-center gap-2">
                  <input type="checkbox" className="accent-brand-600" checked={followUpsOn} onChange={(e) => setFollowUpsOn(e.target.checked)} />
                  Ask me one follow-up question after each answer
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" className="accent-brand-600" checked={dictate} onChange={(e) => setDictate(e.target.checked)} />
                  Dictate answers with my microphone{" "}
                  {!dictation.supported && <span className="text-muted">(not supported in this browser)</span>}
                </label>
                {dictate && (
                  <p className="text-xs text-muted">
                    Dictation uses your browser&apos;s speech service, which may send audio to its provider.
                  </p>
                )}
              </>
            )}
          </div>
          {errorBox}
          <button
            onClick={mode === "video" ? beginPractice : () => void start()}
            disabled={busy || !ready}
            className="btn btn-primary !px-6 !py-3"
          >
            {busy ? "Preparing your first question..." : "Start interview"}
          </button>
        </div>
      </div>
    );
  }

  if (phase === "scoring") {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-24 text-center">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-brand-100 border-t-brand-500" />
        <p className="text-lg font-bold">Marking your interview</p>
        <p className="text-sm text-muted">Checking each answer for structure, evidence and fit. This takes a few seconds.</p>
      </div>
    );
  }

  if (phase === "done" && result) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <section className="card flex flex-col items-center gap-6 p-6 sm:flex-row">
          <ScoreRing value={Math.round(result.overall)} size={140} label="percent of behaviours shown" />
          <div className="space-y-2">
            <h1 className="page-title">Your result</h1>
            <p className="text-ink/80">{result.summary}</p>
          </div>
        </section>
        <div className="grid gap-4 sm:grid-cols-2">
          <section className="card animate-fade-up space-y-2 p-5">
            <h2 className="font-bold text-mint-600">What worked</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {result.strengths.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </section>
          <section className="card animate-fade-up space-y-2 p-5">
            <h2 className="font-bold text-sun-600">To improve</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {result.improvements.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
          </section>
        </div>
        <MarkingExplainer stage={stage} />
        <section className="card animate-fade-up space-y-2 p-5">
          <h2 className="font-bold">Next 3 things to practise</h2>
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            {result.nextSteps.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ol>
        </section>
        <FeedbackAsk />
        {history.map((t, i) => {
          const r = result.turns[i];
          return (
            <section
              key={i}
              className="card animate-fade-up space-y-3 p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-bold">
                  <span className="text-brand-600">Q{i + 1}.</span> {t.question}
                </h3>
                <span className="shrink-0 rounded-md bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">
                  {r.indicators ? `${bandFor(indicatorShare(r.indicators as IndicatorResult[]))}` : `${r.score}/10`}
                </span>
              </div>
              <p className="text-sm text-muted">
                <strong className="text-ink">You said:</strong> {t.answer}
              </p>
              {mode === "video" && spokenSecs[i] !== undefined && <DeliveryNote text={t.answer} seconds={spokenSecs[i]} limit={preset.answerSeconds} />}
              <p className="text-sm">{r.feedback}</p>
              {r.indicators && <IndicatorList items={r.indicators as IndicatorResult[]} note={rubricNote(stage)} />}
              <div className="flex flex-wrap gap-2 text-xs font-semibold">
                {(["situation", "task", "action", "result"] as const).map((k) => (
                  <span
                    key={k}
                    className={`rounded-md px-2.5 py-1 capitalize ${
                      r.star[k] ? "bg-mint-50 text-mint-600" : "bg-coral-50 text-coral-600"
                    }`}
                  >
                    {r.star[k] ? "✓" : "✗"} {k}
                  </span>
                ))}
              </div>
              <p className="callout bg-brand-50">
                <strong>Stronger answer:</strong> {r.betterAnswer}
              </p>
            </section>
          );
        })}
        <div className="flex gap-3">
          <button onClick={reset} className="btn btn-primary">
            Try again
          </button>
          <Link href="/progress" className="btn btn-secondary">
            See progress
          </Link>
        </div>
      </div>
    );
  }

  const video = mode === "video";
  const timing = vstate === "recording";
  const isLast = history.length + 1 >= total;
  const continueLabel = busy ? "Thinking..." : isLast ? "Finish and get feedback" : "Continue";
  const liveCaption = `${captionFinal} ${captionInterim}`.trim();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm font-semibold text-muted">
          <p>{practice ? "Practice question (not marked)" : `Question ${history.length + 1} of ${total}`}</p>
          {video && (timing || vstate === "thinking") && (
            <p
              role="timer"
              aria-label={vstate === "thinking" ? "Thinking time left" : "Answer time left"}
              className={`rounded-md px-3 py-1 text-base font-semibold tabular-nums ${
                left <= 10 ? "animate-pulse bg-coral-50 text-coral-600" : "bg-brand-50 text-brand-700"
              }`}
              aria-live="off"
            >
              {vstate === "thinking" ? "Think " : ""}
              {mmss(left)}
            </p>
          )}
        </div>
        {!practice && <Progress value={history.length} max={total} label="Interview progress" />}
      </div>
      <div key={question} className="card animate-pop p-6">
        <p className="mb-2 text-xs font-bold uppercase tracking-wide text-brand-600">Interviewer</p>
        <h1 className="text-xl font-bold leading-snug sm:text-2xl">{question}</h1>
      </div>
      {video && <CameraPreview />}
      {video && <DiagPanel />}
      {video ? (
        <>
          {vstate === "thinking" && (
            <div className="card space-y-4 p-5">
              <p className="text-sm text-muted">
                Thinking time: {spoken(preset.thinkSeconds)}. Recording starts automatically when it runs out, then you have{" "}
                {spoken(preset.answerSeconds)} to answer.{" "}
                {practice
                  ? "This practice answer is only played back to you here; it isn't sent anywhere or marked."
                  : "Your answer is transcribed and marked."}
              </p>
              <MicPicker value={micId} onChange={setMicId} refreshKey={micRefresh} />
              {supportProblem && (
                <p role="alert" className="callout bg-coral-50 text-coral-600">
                  {supportProblem}
                </p>
              )}
              {errorBox}
              <div className="flex flex-wrap items-center gap-4">
                <button onClick={() => { setRunning(false); void beginTimed(); }} className="btn btn-primary">
                  Start answering now
                </button>
                {practice && (
                  <button onClick={() => void start()} disabled={busy} className="text-sm font-semibold text-brand-700 underline">
                    {busy ? "Preparing your first question..." : "Skip practice and start the interview"}
                  </button>
                )}
              </div>
            </div>
          )}

          {vstate === "starting" && (
            <p className="card p-5 text-sm text-muted" aria-live="polite">
              Starting your microphone… if your browser asks, choose Allow.
            </p>
          )}

          {vstate === "problem" && (
            <div className="card space-y-4 p-5">
              <p role="alert" className="callout bg-coral-50 text-coral-600">
                {recorder.error || "We couldn't start your microphone."}
              </p>
              <MicPicker value={micId} onChange={setMicId} refreshKey={micRefresh} />
              <div className="flex flex-wrap gap-3">
                <button onClick={() => void beginTimed()} className="btn btn-primary">
                  Try again
                </button>
                <button onClick={switchToText} className="btn btn-secondary">
                  Switch to a text interview instead
                </button>
              </div>
            </div>
          )}

          {vstate === "recording" && (
            <div className="card space-y-4 p-5" aria-live="polite">
              <div className="flex flex-wrap items-center gap-4">
                <span className="flex items-center gap-2 text-sm font-semibold text-coral-600">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-coral-600" aria-hidden />
                  Listening. Speak your answer now.
                </span>
                <LevelMeter level={recorder.level} active />
              </div>
              {recorder.deviceLabel && (
                <p className="text-xs text-muted">
                  Using: <strong className="text-ink">{recorder.deviceLabel}</strong>
                </p>
              )}
              {liveCaption && (
                <p className="rounded-md bg-soft p-3 text-sm leading-relaxed text-ink/80" aria-hidden>
                  <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
                    Live captions (approximate)
                  </span>
                  {liveCaption}
                </p>
              )}
              {recorder.muted && <MutedNotice />}
              {!heard && !recorder.muted && left <= preset.answerSeconds - 5 && (
                <p role="alert" className="callout bg-sun-50 text-sun-600">
                  We can&apos;t hear you yet. Check your microphone is on and not muted, speak a little louder, or pick a
                  different microphone after this answer.
                </p>
              )}
              <button onClick={() => void finishVideoAnswer()} className="btn btn-primary">
                Finish answer
              </button>
            </div>
          )}

          {vstate === "transcribing" && (
            <div className="card flex items-center gap-3 p-5 text-sm text-muted" aria-live="polite">
              <span className="h-5 w-5 animate-spin rounded-full border-[3px] border-brand-100 border-t-brand-600" aria-hidden />
              Transcribing your answer…
            </div>
          )}

          {vstate === "failed" && (
            <div className="card space-y-4 p-5">
              <p role="alert" className="callout bg-coral-50 text-coral-600">
                {error || "We couldn't transcribe your answer."} Your recording is still here, so you can try again
                without re-recording.
              </p>
              <div className="flex flex-wrap gap-3">
                <button onClick={() => void transcribeRecording()} className="btn btn-primary">
                  Try transcribing again
                </button>
                <button onClick={() => recordAgain(true)} className="btn btn-secondary">
                  Record again
                </button>
              </div>
            </div>
          )}

          {vstate === "review" && practice && (
            <div className="card space-y-4 p-5">
              {practiceUrl ? (
                <div className="space-y-2">
                  <p className="eyebrow">Your practice answer</p>
                  <audio controls src={practiceUrl} className="w-full" aria-label="Your practice answer" />
                  <p className="text-sm text-muted">
                    Listen back: did you answer the question, give an example, and finish before the time ran out?
                  </p>
                </div>
              ) : (
                <p role="alert" className="callout bg-sun-50 text-sun-600">
                  Nothing was recorded. Check your microphone is on and not muted, then try the practice again.
                </p>
              )}
              {silent && practiceUrl && (
                <p className="callout bg-sun-50 text-sun-600 text-sm">It sounded very quiet. Check your microphone before you start.</p>
              )}
              {errorBox}
              <div className="flex flex-wrap items-center gap-4">
                <button onClick={() => void start()} disabled={busy} className="btn btn-primary">
                  {busy ? "Preparing your first question..." : "Start the real interview"}
                </button>
                <button onClick={() => recordAgain(true)} disabled={busy} className="btn btn-secondary">
                  Try the practice again
                </button>
              </div>
            </div>
          )}

          {vstate === "review" && !practice && (
            <div className="card space-y-4 p-5">
              {silent ? (
                <>
                  {wasMuted ? (
                    <MutedNotice />
                  ) : (
                    <p role="alert" className="callout bg-sun-50 text-sun-600">
                      {quiet
                        ? "We couldn't hear anything. Check your microphone is on, not muted, and that the right one is selected, then record again."
                        : "We couldn't make out what you said. Try again, speaking clearly and a little closer to the microphone."}
                    </p>
                  )}
                  <MicPicker value={micId} onChange={setMicId} refreshKey={micRefresh} />
                  <p className="text-sm text-muted">Nothing usable was captured, so recording again doesn&apos;t count as a re-record.</p>
                  <div className="flex flex-wrap gap-3">
                    <button onClick={() => recordAgain(true)} className="btn btn-primary">
                      Record again
                    </button>
                    <button onClick={submitAnswer} disabled={busy} className="btn btn-secondary">
                      {busy ? "Thinking..." : "Skip this question"}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <p className="eyebrow">What we heard</p>
                    <p className="whitespace-pre-line text-[15px] leading-relaxed">{answer}</p>
                  </div>
                  {errorBox}
                  <div className="flex flex-wrap items-center gap-4">
                    <button onClick={submitAnswer} disabled={busy} className="btn btn-primary">
                      {continueLabel}
                    </button>
                    {retakesLeft > 0 ? (
                      <button onClick={() => recordAgain(false)} disabled={busy} className="text-sm font-semibold text-brand-700 underline">
                        Re-record ({retakesLeft} left)
                      </button>
                    ) : (
                      <span className="text-xs text-muted">
                        No re-records on these settings, as in the real interview. Small transcription slips won&apos;t matter
                        much for your feedback.
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          <textarea
            className="input h-44"
            aria-label="Your answer"
            placeholder="Answer here. Try to use STAR: Situation, Task, Action, Result."
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            maxLength={4000}
          />
          {dictation.supported && (
            <button
              type="button"
              onClick={dictation.listening ? dictation.stop : dictation.start}
              className="text-sm text-muted underline"
            >
              {dictation.listening ? "Stop dictating" : "Dictate with microphone"}
            </button>
          )}
          {followUp && (
            <div className="space-y-2 rounded-lg border border-brand-100 bg-brand-50 p-4">
              <p className="text-sm font-bold text-brand-700">Follow-up question</p>
              <p className="font-semibold">{followUp}</p>
              <textarea
                className="input h-28 bg-white"
                aria-label="Your answer to the follow-up question"
                placeholder="Answer the follow-up here."
                value={fuAnswer}
                onChange={(e) => setFuAnswer(e.target.value)}
                maxLength={1500}
              />
            </div>
          )}
          {errorBox}
          <div>
            <button
              onClick={submitAnswer}
              disabled={busy || (!video && answer.trim().length < 5)}
              className="btn btn-primary"
            >
              {busy
                ? "Thinking..."
                : followUpsOn && !video && !followUp
                  ? "Submit and get a follow-up"
                  : isLast
                    ? "Finish and get feedback"
                    : video
                      ? "Submit early"
                      : "Next question"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

const SOURCE_LABEL = { official: "Published behaviour", reported: "Reported guidance" } as const;

/** What one answer was marked against: each indicator, whether it was shown, and the words of the answer that show it. */
function IndicatorList({ items, note }: { items: IndicatorResult[]; note: string }) {
  const shown = items.filter((i) => i.status === "shown").length;
  return (
    <div className="rounded-md border border-line p-3" aria-label="What this answer was marked against">
      <p className="text-sm font-semibold">
        {shown} of {items.length} behaviours shown
      </p>
      <ul className="mt-2 space-y-2">
        {items.map((i) => (
          <li key={i.id} className="text-sm">
            <span className={`mr-1.5 font-bold ${i.status === "shown" ? "text-mint-600" : i.status === "partly" ? "text-sun-600" : "text-coral-600"}`} aria-label={i.status === "shown" ? "Shown" : i.status === "partly" ? "Partly shown" : "Not shown"}>
              {i.status === "shown" ? "✓" : i.status === "partly" ? "~" : "✗"}
            </span>
            {i.text}
            <a href={i.url} target="_blank" rel="noopener noreferrer" className="ml-2 text-xs text-muted underline">
              {SOURCE_LABEL[i.source]}
            </a>
            {i.evidence && <span className="mt-0.5 block text-xs text-muted">You said: &ldquo;{i.evidence}&rdquo;</span>}
            {!i.verified && <span className="mt-0.5 block text-xs text-muted">We could not find words in your answer for this, so it is not counted.</span>}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted">{note}</p>
    </div>
  );
}

/** Where the marking comes from and what it cannot tell you, with the sources. */
function MarkingExplainer({ stage }: { stage: Stage }) {
  return (
    <details className="card animate-fade-up p-5">
      <summary className="cursor-pointer font-bold">How this was marked, and what it can and cannot tell you</summary>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
        <li>
          <strong>On what you said, not how you looked or sounded.</strong> HireVue states that its AI scoring analyses the transcript of an answer against competencies set for the role, and not facial expressions, body language, appearance or tone of voice (
          <a className="underline" href="https://www.hirevue.com/platform/our-science" target="_blank" rel="noopener noreferrer">
            HireVue
          </a>
          ). We mark the same way.
        </li>
        <li>
          <strong>Against published behaviours.</strong> {stage === "competency" || stage === "ethics" ? "Your answers are checked against the Civil Service behaviours for entry-level roles, which are written as things you can see someone do (" : "There is no published rubric for this type of answer, so we use guidance that candidate and prep sources agree on ("}
          <a className="underline" href="https://www.gov.uk/government/publications/success-profiles/success-profiles-civil-service-behaviours" target="_blank" rel="noopener noreferrer">
            gov.uk
          </a>
          ,{" "}
          <a className="underline" href="https://managementconsulted.com/hirevue-interview/" target="_blank" rel="noopener noreferrer">
            Management Consulted
          </a>
          ).
        </li>
        <li>
          <strong>Every tick needs your own words.</strong> We only count a behaviour if we can quote it from your answer. If the quote is not really in what you said, it does not count.
        </li>
        <li>
          <strong>It is practice, not a prediction.</strong> No employer publishes its mark scheme, and HireVue says each employer sets its own criteria. A high result here does not mean you would pass, and a low one does not mean you would fail. Employers also have people make the final call.
        </li>
      </ul>
    </details>
  );
}

/** Pace, filler words and time used for one spoken answer, worked out from the transcript on this device. */
function DeliveryNote({ text, seconds, limit }: { text: string; seconds: number; limit: number }) {
  const d = analyseDelivery(text, seconds, limit);
  const paceText = d.pace === null ? null : `${d.wpm} words a minute (${d.pace === "good" ? "a good pace" : d.pace === "fast" ? "fast" : "slow"})`;
  return (
    <div className="rounded-md border border-line bg-soft p-3 text-xs" aria-label="How you delivered this answer">
      <p className="font-bold text-ink">How you delivered it</p>
      <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-muted">
        <li>
          Time: {seconds} of {limit} seconds
        </li>
        {paceText && <li>Pace: {paceText}</li>}
        <li>
          Fillers: {d.fillerTotal === 0 ? "none found" : d.fillers.map((f) => `${f.word} ×${f.count}`).join(", ")}
        </li>
      </ul>
      {d.tips.map((t) => (
        <p key={t} className="mt-1 text-ink/80">
          {t}
        </p>
      ))}
      <p className="mt-1 text-muted">
        Worked out from your transcript. Transcription can leave out some ums and uhs, so the real count may be higher. Pauses and eye contact are not measured. HireVue says its AI scoring does not use tone of voice or visuals, so this does not affect your marks. A person watching a recording may still notice pace and clarity.
      </p>
    </div>
  );
}

export default function InterviewApp(props: React.ComponentProps<typeof InterviewInner>) {
  return (
    <RequireAccount what="practise a mock interview">
      <InterviewInner {...props} />
    </RequireAccount>
  );
}
