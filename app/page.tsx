"use client";

import { useState } from "react";

export default function Home() {
  const [notes, setNotes] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const wordCount = notes.trim() ? notes.trim().split(/\s+/).length : 0;

  async function askAi() {
    setError("");
    setAnswer("");
    if (question.trim().length < 3) {
      setError("Please write a question first.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, notes }),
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
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-6 p-6">
      <header>
        <h1 className="text-4xl font-bold">College Notes AI</h1>
        <p className="mt-2 text-gray-600">
          Paste your notes. Ask a question. Get a simple answer.
        </p>
      </header>

      <section className="flex flex-col gap-2">
        <label htmlFor="notes" className="font-semibold">
          Your notes (optional)
        </label>
        <textarea
          id="notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Paste your class notes here..."
          className="min-h-40 rounded-lg border border-gray-300 p-3"
        />
        <p className="text-sm text-gray-500">{wordCount} words</p>
      </section>

      <section className="flex flex-col gap-2">
        <label htmlFor="question" className="font-semibold">
          Ask AI a question
        </label>
        <textarea
          id="question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Example: Explain photosynthesis in simple words"
          className="min-h-24 rounded-lg border border-gray-300 p-3"
        />
        <button
          type="button"
          onClick={askAi}
          disabled={loading}
          className="self-start rounded-lg bg-black px-5 py-2 font-semibold text-white disabled:opacity-50"
        >
          {loading ? "Thinking..." : "Ask AI"}
        </button>
      </section>

      {error ? (
        <p className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>
      ) : null}

      {answer ? (
        <section className="rounded-lg bg-gray-50 p-4">
          <h2 className="mb-2 font-semibold">Answer</h2>
          <p className="whitespace-pre-wrap">{answer}</p>
        </section>
      ) : null}
    </main>
  );
}
