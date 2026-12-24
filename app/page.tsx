"use client";

import { useEffect, useRef, useState } from "react";

type Mode = "chat" | "summary" | "quiz";
type Message = { role: "user" | "ai"; text: string; title?: string };
type HistoryItem = { id: number; title: string; messages: Message[] };

const SUGGESTIONS = [
  { label: "Explain photosynthesis in simple words", mode: "chat" as Mode },
  { label: "Make summary of my notes", mode: "summary" as Mode },
  { label: "Make a practice quiz from my notes", mode: "quiz" as Mode },
  { label: "What is an operating system?", mode: "chat" as Mode },
];

export default function Home() {
  const [notes, setNotes] = useState("");
  const [question, setQuestion] = useState("");
  const [mode, setMode] = useState<Mode>("chat");
  const [messages, setMessages] = useState<Message[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");
  const [imageData, setImageData] = useState("");
  const [imageMime, setImageMime] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [showNotes, setShowNotes] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("college-notes-ai-history");
      if (saved) setHistory(JSON.parse(saved) as HistoryItem[]);
    } catch {}
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  function saveHistory(next: HistoryItem[]) {
    setHistory(next);
    try {
      localStorage.setItem("college-notes-ai-history", JSON.stringify(next.slice(0, 20)));
    } catch {}
  }

  function newChat() {
    if (messages.length) {
      const title = messages[0].text.slice(0, 42) || "Study chat";
      saveHistory([{ id: Date.now(), title, messages }, ...history]);
    }
    setMessages([]);
    setQuestion("");
    setNotes("");
    setError("");
    removeFile();
    setSidebarOpen(false);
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
    if (file.type.startsWith("text/") || file.name.endsWith(".txt") || file.name.endsWith(".md")) {
      const text = await file.text();
      setNotes((old) => (old ? old + "\n\n" + text : text));
      setShowNotes(true);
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

  async function send(selectedMode: Mode = mode, selectedQuestion: string = question) {
    setError("");
    if (selectedMode === "chat" && selectedQuestion.trim().length < 3 && !imageData) {
      setError("Please write a question or upload a photo first.");
      return;
    }
    if (selectedMode !== "chat" && notes.trim().length < 30 && !imageData) {
      setShowNotes(true);
      setError("Paste your notes or upload a photo first, then tap Summary or Quiz.");
      return;
    }
    const userText =
      selectedMode === "summary"
        ? "Make summary of my notes"
        : selectedMode === "quiz"
          ? "Make a practice quiz from my notes"
          : selectedQuestion.trim() || "Explain this photo in simple words";
    const nextMessages: Message[] = [...messages, { role: "user", text: userText }];
    setMessages(nextMessages);
    setQuestion("");
    setLoading(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: selectedQuestion,
          notes,
          mode: selectedMode,
          imageData,
          imageMime,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      setMessages([
        ...nextMessages,
        {
          role: "ai",
          text: data.answer ?? "",
          title: selectedMode === "summary" ? "Summary" : selectedMode === "quiz" ? "Practice quiz" : "Answer",
        },
      ]);
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const wordCount = notes.trim() ? notes.trim().split(/\s+/).length : 0;

  return (
    <div className="flex min-h-screen bg-white text-slate-900 max-md:bg-black max-md:text-white">
      <aside
        className={`${sidebarOpen ? "fixed inset-y-0 left-0 z-40 flex" : "hidden"} w-72 shrink-0 flex-col border-r border-slate-200 bg-slate-50 p-4 md:static md:flex`}
      >
        <div className="flex items-center justify-between">
          <p className="text-lg font-bold">College Notes AI</p>
          <button type="button" onClick={() => setSidebarOpen(false)} className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-200 md:hidden">
            ✕
          </button>
        </div>

        <button type="button" onClick={newChat} className="mt-6 flex items-center gap-3 rounded-xl px-3 py-2.5 text-left font-medium hover:bg-slate-200">
          <span aria-hidden="true">✎</span> New chat
        </button>
        <button type="button" onClick={() => { setMode("summary"); setShowNotes(true); setSidebarOpen(false); }} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left font-medium hover:bg-slate-200">
          <span aria-hidden="true">▤</span> Summary
        </button>
        <button type="button" onClick={() => { setMode("quiz"); setShowNotes(true); setSidebarOpen(false); }} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left font-medium hover:bg-slate-200">
          <span aria-hidden="true">?</span> Practice quiz
        </button>
        <button type="button" onClick={() => { setShowNotes(!showNotes); setSidebarOpen(false); }} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left font-medium hover:bg-slate-200">
          <span aria-hidden="true">▦</span> My notes {wordCount ? `(${wordCount} words)` : ""}
        </button>

        <p className="mt-8 px-3 text-sm font-semibold text-slate-500">Recents</p>
        <div className="mt-2 flex-1 space-y-1 overflow-y-auto">
          {history.length === 0 ? (
            <p className="px-3 py-2 text-sm text-slate-400">No chats yet</p>
          ) : (
            history.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => { setMessages(item.messages); setSidebarOpen(false); }}
                className="block w-full truncate rounded-xl px-3 py-2 text-left text-sm hover:bg-slate-200"
              >
                {item.title}
              </button>
            ))
          )}
        </div>

        <div className="border-t border-slate-200 pt-4">
          <div className="flex items-center gap-3 px-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">MJ</div>
            <div>
              <p className="text-sm font-semibold leading-tight">Madhav Jadhav</p>
              <p className="text-xs text-slate-500">Free for students</p>
            </div>
          </div>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between px-4 py-3 max-md:bg-black md:px-6">
          <button type="button" onClick={() => setSidebarOpen(true)} className="rounded-lg px-3 py-2 font-semibold hover:bg-slate-100 max-md:text-white max-md:hover:bg-zinc-800 md:hidden">
            ☰
          </button>
          <p className="font-semibold md:hidden">College Notes AI</p>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">No login needed</span>
        </header>

        <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pb-6 max-md:px-5 max-md:pb-4">
          {messages.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-10 text-center max-md:flex-none max-md:items-start max-md:justify-start max-md:pt-24 max-md:text-left">
              <h1 className="text-3xl font-semibold tracking-tight max-md:text-[32px] max-md:leading-tight sm:text-4xl">What do you want to learn today?</h1>
              <p className="mt-3 max-w-xl text-slate-500 max-md:hidden">
                Paste notes, upload a photo, or ask any question. Get summary, quiz and simple answers.
              </p>
            </div>
          ) : (
            <div className="flex-1 space-y-6 py-6">
              {messages.map((message, index) =>
                message.role === "user" ? (
                  <div key={index} className="flex justify-end">
                    <p className="max-w-[85%] rounded-3xl bg-slate-100 px-5 py-3 leading-7 max-md:bg-zinc-800 max-md:text-white">{message.text}</p>
                  </div>
                ) : (
                  <article key={index} className="max-w-none">
                    {message.title ? <p className="mb-2 text-sm font-semibold text-indigo-700">{message.title}</p> : null}
                    <p className="whitespace-pre-wrap leading-8 text-slate-800 max-md:text-zinc-100">{message.text}</p>
                    <button
                      type="button"
                      onClick={() => void navigator.clipboard.writeText(message.text)}
                      className="mt-3 rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                    >
                      Copy
                    </button>
                  </article>
                )
              )}
              {loading ? <p className="text-slate-500">AI is thinking...</p> : null}
              <div ref={bottomRef} />
            </div>
          )}

          {showNotes ? (
            <div className="mb-4 rounded-3xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <label htmlFor="notes" className="font-semibold">Your notes</label>
                <span className="text-xs text-slate-500">{wordCount} words</span>
              </div>
              <textarea
                id="notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Paste your class notes here..."
                className="mt-3 min-h-36 w-full rounded-2xl border border-slate-300 bg-white p-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          ) : null}

          {fileName ? (
            <div className="mb-3 flex items-center gap-3 rounded-2xl bg-indigo-50 p-3">
              {imagePreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imagePreview} alt="Uploaded notes" className="h-14 w-14 rounded-xl object-cover" />
              ) : null}
              <p className="min-w-0 flex-1 truncate text-sm font-medium text-indigo-900">{fileName}</p>
              <button type="button" onClick={removeFile} className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-red-600">Remove</button>
            </div>
          ) : null}

          {error ? <p className="mb-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</p> : null}

          <input ref={fileInputRef} type="file" accept="image/*,.txt,.md,text/plain" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void handleFile(file); }} />
          <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) void handleFile(file); }} />

          {messages.length === 0 ? (
            <div className="mx-auto mt-6 w-full max-w-xl space-y-1 max-md:mb-6 max-md:mt-auto max-md:max-w-none">
              {SUGGESTIONS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setMode(item.mode);
                    if (item.mode === "chat") void send("chat", item.label);
                    else setShowNotes(true);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-slate-700 hover:bg-slate-100 max-md:px-1 max-md:py-3 max-md:text-lg max-md:text-zinc-200 max-md:hover:bg-zinc-900"
                >
                  <span aria-hidden="true">{item.mode === "quiz" ? "?" : item.mode === "summary" ? "▤" : "✦"}</span>
                  {item.label}
                </button>
              ))}
            </div>
          ) : null}

          <div className="rounded-[28px] border border-slate-200 bg-white p-2 shadow-[0_8px_30px_rgba(0,0,0,0.08)] max-md:rounded-[30px] max-md:border-zinc-800 max-md:bg-zinc-900 max-md:shadow-none">
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send();
                }
              }}
              placeholder="Ask College Notes AI"
              rows={2}
              className="max-h-36 min-h-14 w-full resize-none bg-transparent px-3 py-2 outline-none max-md:min-h-16 max-md:text-lg max-md:text-white max-md:placeholder:text-zinc-400"
            />
            <div className="flex flex-wrap items-center gap-2 px-1 pb-1">
              <button type="button" onClick={() => fileInputRef.current?.click()} className="flex h-10 w-10 items-center justify-center rounded-full text-2xl leading-none hover:bg-slate-100 max-md:text-white max-md:hover:bg-zinc-800" aria-label="Upload photo or file">+</button>
              <button type="button" onClick={() => cameraInputRef.current?.click()} className="rounded-full px-3 py-2 text-sm font-semibold hover:bg-slate-100 max-md:text-white max-md:hover:bg-zinc-800" aria-label="Take a live photo">📷<span className="max-md:hidden"> Camera</span></button>
              <button type="button" onClick={() => setShowNotes(!showNotes)} className="rounded-full px-3 py-2 text-sm font-semibold hover:bg-slate-100 max-md:text-white max-md:hover:bg-zinc-800">Notes</button>
              <div className="ml-auto flex rounded-full bg-slate-100 p-1 max-md:bg-zinc-800">
                {(["chat", "summary", "quiz"] as Mode[]).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setMode(item)}
                    className={`rounded-full px-3 py-1.5 text-sm font-semibold capitalize ${mode === item ? "bg-white shadow max-md:bg-zinc-700 max-md:text-white" : "text-slate-600 max-md:text-zinc-300"}`}
                  >
                    {item === "chat" ? "Ask" : item}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void send()}
                disabled={loading}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900 text-xl text-white hover:bg-slate-800 disabled:opacity-50 max-md:h-11 max-md:w-11 max-md:bg-blue-600 max-md:hover:bg-blue-500"
                aria-label="Send"
              >
                ↑
              </button>
            </div>
          </div>

          <p className="mt-5 text-center text-xs text-slate-400 max-md:hidden">
            College Notes AI can make mistakes. Check important points with your textbook.
          </p>
        </section>
      </main>
    </div>
  );
}
