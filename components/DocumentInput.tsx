"use client";

import { useId, useRef, useState } from "react";
import { extractFileText } from "@/lib/api";

const MAX_MB = 4;
const wordsIn = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);

type Props = {
  value: string;
  onChange: (text: string) => void;
  /** What the person is adding, in the sentence "Upload your ...": "CV", "personal statement", "job advert". */
  what: string;
  maxChars?: number;
  /** Shown beside the title, for example "(optional)". */
  note?: string;
  /** Rows for the paste box. */
  rows?: number;
  placeholder?: string;
};

/**
 * Upload first. A file is read on the server and shown as a small card (name and word count): the text itself stays out of
 * the way unless the person chooses to see or edit it. Pasting is one click away for people who would rather.
 */
export default function DocumentInput({ value, onChange, what, maxChars = 8000, note, rows = 8, placeholder }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [pasting, setPasting] = useState(false);
  const [showText, setShowText] = useState(false);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function pick(file?: File) {
    if (!file) return;
    setMsg("");
    setError("");
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`That file is too large. The limit is ${MAX_MB} MB.`);
      return;
    }
    setBusy(true);
    try {
      const got = await extractFileText(file);
      const text = got.text.slice(0, maxChars);
      if (!text.trim()) {
        setError("We could not find any text in that file. If it is a scan or photo, paste the text instead.");
        return;
      }
      onChange(text);
      setFileName(file.name);
      setPasting(false);
      setShowText(false);
      if (got.truncated || got.text.length > maxChars) setMsg("The file was long, so only the first part is used. Open the text to trim it to what you want reviewed.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  function clear() {
    onChange("");
    setFileName("");
    setPasting(false);
    setShowText(false);
    setMsg("");
    setError("");
  }

  const hidden = (
    <input
      ref={input}
      id={id}
      type="file"
      accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      className="sr-only"
      onChange={(e) => pick(e.target.files?.[0])}
      disabled={busy}
    />
  );
  const title = (
    <p className="text-sm font-medium">
      {what[0].toUpperCase() + what.slice(1)} {note && <span className="font-normal text-muted">{note}</span>}
    </p>
  );
  const status = (
    <>
      {msg && <p className="text-sm text-sun-600">{msg}</p>}
      {error && (
        <p className="text-sm text-coral-600" role="alert">
          {error}
        </p>
      )}
    </>
  );

  // A file has been read: show it as a card, with the text tucked behind a toggle.
  if (fileName) {
    return (
      <div className="space-y-2">
        {title}
        {hidden}
        <div className="card flex flex-wrap items-center gap-3 p-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-50 text-xs font-bold text-brand-700" aria-hidden="true">
            {fileName.split(".").pop()?.slice(0, 4).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{fileName}</p>
            <p className="text-xs text-muted">{wordsIn(value)} words read</p>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <button type="button" className="chip" onClick={() => setShowText((s) => !s)} aria-expanded={showText}>
              {showText ? "Hide text" : "View or edit text"}
            </button>
            <label htmlFor={id} className="chip">
              {busy ? "Reading..." : "Replace"}
            </label>
            <button type="button" className="chip" onClick={clear}>
              Remove
            </button>
          </div>
        </div>
        {showText && <textarea className="input h-56 w-full font-normal" value={value} onChange={(e) => onChange(e.target.value.slice(0, maxChars))} aria-label={`Text of your ${what}`} />}
        {status}
      </div>
    );
  }

  // Pasted or typed text.
  if (pasting || value) {
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          {title}
          <span className="text-xs">
            {hidden}
            <label htmlFor={id} className="cursor-pointer font-semibold text-brand-700 underline">
              Upload a file instead
            </label>
            {value && (
              <>
                {" · "}
                <button type="button" className="font-semibold text-brand-700 underline" onClick={clear}>
                  Clear
                </button>
              </>
            )}
          </span>
        </div>
        <textarea
          className="input w-full font-normal"
          style={{ height: `${rows * 1.5 + 1.2}rem` }}
          value={value}
          placeholder={placeholder ?? `Paste your ${what} here`}
          onChange={(e) => onChange(e.target.value.slice(0, maxChars))}
          aria-label={`Your ${what}`}
        />
        {status}
      </div>
    );
  }

  // Nothing yet: a drop area is the default.
  return (
    <div className="space-y-2">
      {title}
      {hidden}
      <label
        htmlFor={id}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          pick(e.dataTransfer.files?.[0]);
        }}
        className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed px-4 py-7 text-center transition ${drag ? "border-brand-600 bg-brand-50" : "border-[#b9cfd0] bg-soft hover:border-brand-600 hover:bg-brand-50"}`}
      >
        <svg viewBox="0 0 24 24" className="h-7 w-7 text-brand-600" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 16V4m0 0 4 4m-4-4L8 8M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
        </svg>
        <span className="font-semibold">{busy ? "Reading your file..." : `Upload your ${what}`}</span>
        <span className="text-xs text-muted">PDF or Word. Drag it here or click to choose. We read the text and do not store the file.</span>
      </label>
      <p className="text-xs text-muted">
        Prefer to paste?{" "}
        <button type="button" className="font-semibold text-brand-700 underline" onClick={() => setPasting(true)}>
          Paste text instead
        </button>
      </p>
      {status}
    </div>
  );
}
