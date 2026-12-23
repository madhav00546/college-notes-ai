"use client";
import { useState } from "react";

export default function Home() {
  const [notes, setNotes] = useState("");
  const words = notes.trim() ? notes.trim().split(/\s+/).length : 0;
  return (
    <main className="min-h-screen bg-slate-50 p-8">
      <h1 className="text-4xl font-bold">College Notes AI</h1>
      <p className="mt-3 text-slate-600">Paste your notes. Get summary and quiz.</p>
      <textarea value={notes} onChange={(e) => setNotes(e.target.value)}
        placeholder="Paste your notes here..."
        className="mt-6 h-48 w-full max-w-2xl rounded border p-3" />
      <p className="mt-2 text-sm text-slate-500">{words} words</p>
    </main>
  );
}