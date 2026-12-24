"use client";

import { useRef, useState } from "react";

type Mode = "chat" | "summary" | "quiz";

const EXAMPLES = [
  "Explain photosynthesis in simple words",
  "What is an operating system?",
  "Difference between RAM and ROM",
  "Explain Newton's first law with an example",
];

export default function Home() {
  const [notes, setNotes] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [answerTitle, setAnswerTitle] = useState("Answer");
  const [loading, setLoading] = useState<Mode | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [fileName, setFileName] = useState("");
  const [imageData, setImageData] = useState("");
  const [imageMime, setImageMime] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const wordCount = notes.trim() ? notes.trim().split(/\s+/).length : 0;

  async function run(mode: Mode) {
    setError("");
    setCopied(false);
    if (mode === "chat" && question.trim().length < 3 && !imageData) {
      setError("Please write a question or upload a photo first.");
      return;
    }
    if (mode !== "chat" && notes.trim().length < 30 && !imageData) {
      setError("Please paste notes or upload a photo/file first.");
      return;
    }
    setLoading(mode);
    setAnswer("");
    setAnswerTitle(
      mode === "summary" ? "Summary" : mode === "quiz" ? "Practice quiz" : "Answer"
    );
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, notes, mode, imageData, imageMime }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      setAnswer(data.answer ?? "");
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(null);
    }
  }

  async function handleFile(file: File) {
    setError("");
    if (!file.type.startsWith("image/") && file.size > 3 * 1024 * 1024) {
      setError("File is too large. Please upload a file under 3 MB.");
      return;
    }
    setFileName(file.name);
    if (file.type.startsWith("image/")) {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const maxSize = 1600;
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const context = canvas.getContext("2d");
        if (!context) {
          setError("Could not read this photo. Please try another photo.");
          URL.revokeObjectURL(objectUrl);
          return;
        }
        context.drawImage(img, 0, 0, canvas.width, canvas.height);
        const result = canvas.toDataURL("image/jpeg", 0.82);
        setImagePreview(result);
        setImageData(result.split(",")[1] ?? "");
        setImageMime("image/jpeg");
        URL.revokeObjectURL(objectUrl);
      };
      img.onerror = () => {
        setError("Could not read this photo. Please try JPG or PNG photo.");
        URL.revokeObjectURL(objectUrl);
      };
      img.src = objectUrl;
      return;
    }
    if (
      file.type.startsWith("text/") ||
      file.name.endsWith(".txt") ||
      file.name.endsWith(".md")
    ) {
      const text = await file.text();
      setNotes((old) => (old ? old + "\n\n" + text : text));
      setImageData("");
      setImageMime("");
      setImagePreview("");
      return;
    }
    setFileName("");
    setError("Please upload a photo (JPG/PNG) or a text file (.txt). PDF support coming soon.");
  }

  function removeFile() {
    setFileName("");
    setImageData("");
    setImageMime("");
    setImagePreview("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  }

  async function copyAnswer() {
    try {
      await navigator.clipboard.writeText(answer);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const busy = loading !== null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold text-white">
              C
            </div>
            <div>
              <p className="text-lg font-bold leading-tight">College Notes AI</p>
              <p className="text-xs text-slate-500">Study smarter, not longer</p>
            </div>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            Free for students
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-5 py-8">
        <section className="text-center">
          <h1 className="text-3xl font-bold sm:text-4xl">
            Paste notes or upload a photo. Get summary, quiz and answers.
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-slate-600">
            No login. Paste your class notes, then tap one button. Ask any
            question and get a simple answer in seconds.
          </p>
        </section>

        <section className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="font-semibold">1. Paste notes</p>
            <p className="mt-1 text-sm text-slate-600">
              Copy notes from your class, PDF or notebook.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="font-semibold">2. Choose a tool</p>
            <p className="mt-1 text-sm text-slate-600">
              Summary for revision, quiz for practice, chat for doubts.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="font-semibold">3. Learn fast</p>
            <p className="mt-1 text-sm text-slate-600">
              Simple English answers you can copy and revise.
            </p>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="notes" className="font-semibold">
              Your notes
            </label>
            <span className="text-xs text-slate-500">{wordCount} words</span>
          </div>
          <textarea
            id="notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Paste your class notes here..."
            className="mt-3 min-h-44 w-full rounded-xl border border-slate-300 p-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.txt,.md,text/plain"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
          {fileName ? (
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-indigo-50 p-3">
              {imagePreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imagePreview} alt="Uploaded notes" className="h-16 w-16 rounded-lg object-cover" />
              ) : null}
              <p className="min-w-0 flex-1 truncate text-sm font-medium text-indigo-900">{fileName}</p>
              <button type="button" onClick={removeFile} className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-red-600">
                Remove
              </button>
            </div>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-800 hover:bg-slate-100"
              aria-label="Upload photo or file"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-lg leading-none text-white">+</span>
              Upload photo / file
            </button>
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-800 hover:bg-slate-100"
              aria-label="Take a live photo with camera"
            >
              <span aria-hidden="true">📷</span>
              Take photo
            </button>
            <button
              type="button"
              onClick={() => run("summary")}
              disabled={busy}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading === "summary" ? "Making summary..." : "Make summary"}
            </button>
            <button
              type="button"
              onClick={() => run("quiz")}
              disabled={busy}
              className="rounded-xl border border-indigo-600 px-5 py-2.5 font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
            >
              {loading === "quiz" ? "Making quiz..." : "Make quiz"}
            </button>
            {notes ? (
              <button
                type="button"
                onClick={() => setNotes("")}
                className="rounded-xl px-4 py-2.5 font-semibold text-slate-500 hover:bg-slate-100"
              >
                Clear notes
              </button>
            ) : null}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <label htmlFor="question" className="font-semibold">
            Ask AI a question
          </label>
          <textarea
            id="question"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Example: Explain photosynthesis in simple words"
            className="mt-3 min-h-24 w-full rounded-xl border border-slate-300 p-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => setQuestion(example)}
                className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200"
              >
                {example}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => run("chat")}
            disabled={busy}
            className="mt-4 rounded-xl bg-slate-900 px-6 py-2.5 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {loading === "chat" ? "Thinking..." : "Ask AI"}
          </button>
        </section>

        {error ? (
          <p className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </p>
        ) : null}

        {busy ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 text-slate-600 shadow-sm">
            AI is working... please wait a few seconds.
          </section>
        ) : null}

        {answer ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold">{answerTitle}</h2>
              <button
                type="button"
                onClick={copyAnswer}
                className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              >
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <p className="mt-3 whitespace-pre-wrap leading-7 text-slate-800">
              {answer}
            </p>
          </section>
        ) : null}

        <footer className="pb-4 text-center text-sm text-slate-500">
          Built by Madhav Jadhav for students. AI answers can make mistakes,
          so check important points with your textbook.
        </footer>
      </main>
    </div>
  );
}
