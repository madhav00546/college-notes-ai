import { NextResponse } from "next/server";

const MAX_QUESTION_CHARS = 1000;
const MAX_NOTES_CHARS = 8000;
const MAX_IMAGE_BASE64_CHARS = 4_000_000;
type Mode = "chat" | "summary" | "quiz";

function buildPrompt(mode: Mode, question: string, notes: string, hasImage: boolean) {
  const notesText = notes.slice(0, MAX_NOTES_CHARS);
  const imagePart = hasImage
    ? " The student also uploaded a photo/file image. Read the text and diagrams in the image carefully and use them."
    : "";
  if (mode === "summary") {
    return `You are a friendly tutor for college students. Summarise these notes in simple, clear English.${imagePart}\n\nGive:\n1. Short summary (5-7 lines)\n2. Key points (bullet list)\n3. Important terms with one-line meaning\n\nNotes:\n${notesText}`;
  }
  if (mode === "quiz") {
    return `You are a friendly tutor for college students. Make a practice quiz from these notes in simple, clear English.${imagePart}\n\nGive 5 multiple-choice questions. Each question has options A, B, C, D. Put all answers at the end under "Answers".\n\nNotes:\n${notesText}`;
  }
  const notesPart = notes
    ? `\n\nUse these student notes when they help answer:\n${notesText}`
    : "";
  return `You are a friendly tutor for college students. Answer in simple, clear English. Use short paragraphs or bullet points. If the question is unclear, ask one short clarifying question.${imagePart}${notesPart}\n\nStudent question: ${question}`;
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "AI is not switched on yet. Add GEMINI_API_KEY to .env.local." },
      { status: 503 }
    );
  }

  let question = "";
  let notes = "";
  let mode: Mode = "chat";
  let imageData = "";
  let imageMime = "";
  try {
    const body = await request.json();
    question = typeof body.question === "string" ? body.question.trim() : "";
    notes = typeof body.notes === "string" ? body.notes.trim() : "";
    if (body.mode === "summary" || body.mode === "quiz") mode = body.mode;
    if (typeof body.imageData === "string") imageData = body.imageData;
    if (typeof body.imageMime === "string") imageMime = body.imageMime;
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }

  const hasImage = Boolean(imageData && imageMime.startsWith("image/"));
  if (hasImage && imageData.length > MAX_IMAGE_BASE64_CHARS) {
    return NextResponse.json(
      { error: "Photo is too large. Please upload a smaller photo." },
      { status: 400 }
    );
  }
  if (mode === "chat" && question.length < 3 && !hasImage) {
    return NextResponse.json(
      { error: "Please write a question or upload a photo first." },
      { status: 400 }
    );
  }
  if (mode !== "chat" && notes.length < 30 && !hasImage) {
    return NextResponse.json(
      { error: "Please paste notes or upload a photo/file first." },
      { status: 400 }
    );
  }
  if (question.length > MAX_QUESTION_CHARS) {
    return NextResponse.json(
      { error: "Question is too long. Keep it under 1000 characters." },
      { status: 400 }
    );
  }

  const effectiveQuestion =
    question || "Explain this photo/file in simple words for a student.";

  const parts: Array<Record<string, unknown>> = [
    { text: buildPrompt(mode, effectiveQuestion, notes, hasImage) },
  ];
  if (hasImage) {
    parts.push({ inline_data: { mime_type: imageMime, data: imageData } });
  }

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 1200 },
        }),
        signal: AbortSignal.timeout(30000),
      }
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "AI could not answer right now. Please try again." },
        { status: 502 }
      );
    }

    const data = await response.json();
    const answer =
      data?.candidates?.[0]?.content?.parts
        ?.map((part: { text?: string }) => part.text ?? "")
        .join("")
        .trim() ?? "";

    if (!answer) {
      return NextResponse.json(
        { error: "AI gave an empty answer. Please try again." },
        { status: 502 }
      );
    }

    return NextResponse.json({ answer });
  } catch {
    return NextResponse.json(
      { error: "AI could not answer right now. Please try again." },
      { status: 502 }
    );
  }
}
