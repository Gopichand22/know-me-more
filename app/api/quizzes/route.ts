import { NextResponse } from "next/server";
import { createQuiz } from "@/lib/quizzes";
import type { Question } from "@/lib/types";

export const runtime = "nodejs";

interface CreateBody {
  creatorName?: unknown;
  questions?: unknown;
}

/** Validate the incoming payload into a clean Question[] (throws on bad input). */
function parseQuestions(raw: unknown): Question[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error("Add at least one question.");
  }
  if (raw.length > 10) {
    throw new Error("You can add up to 10 questions.");
  }
  return raw.map((q, i) => {
    const text = typeof q?.text === "string" ? q.text.trim() : "";
    const options = Array.isArray(q?.options)
      ? q.options.map((o: unknown) => (typeof o === "string" ? o.trim() : "")).filter(Boolean)
      : [];
    const correctIndex = Number(q?.correctIndex);

    if (!text) throw new Error(`Question ${i + 1} is missing its text.`);
    if (options.length < 2) throw new Error(`Question ${i + 1} needs at least 2 options.`);
    if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) {
      throw new Error(`Pick your answer for question ${i + 1}.`);
    }
    return { id: `q${i}`, text, options, correctIndex };
  });
}

export async function POST(request: Request) {
  let body: CreateBody;
  try {
    body = (await request.json()) as CreateBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const creatorName = typeof body.creatorName === "string" ? body.creatorName.trim() : "";
  if (!creatorName) {
    return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
  }

  let questions: Question[];
  try {
    questions = parseQuestions(body.questions);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid questions.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const { id, ownerKey } = await createQuiz(creatorName.slice(0, 60), questions);
  return NextResponse.json({ id, ownerKey }, { status: 201 });
}
