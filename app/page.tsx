"use client";

import { useState } from "react";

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

  const wordCount = notes.trim() ? notes.trim().split(/\s+/).length : 0;

  async function run(mode: Mode) {
    setError("");
    setCopied(false);
    if (mode === "chat" && question.trim().length < 3) {
      setError("Please write a question first.");
      return;
    }
    if (mode !== "chat" && notes.trim().length < 30) {
      setError("Please paste your notes first (at least a few lines).");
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
        body: JSON.stringify({ question, notes, mode }),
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
            Paste notes. Get summary, quiz and answers.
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
          <div className="mt-4 flex flex-wrap gap-3">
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
