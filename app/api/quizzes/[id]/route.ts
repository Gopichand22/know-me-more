import { NextResponse } from "next/server";
import { getQuiz } from "@/lib/quizzes";
import type { PublicQuestion } from "@/lib/types";

export const runtime = "nodejs";

/**
 * Public quiz fetch for friends who are about to play.
 * IMPORTANT: the correct answers are stripped here so they can't be read from
 * the network — scoring happens server-side on submit instead.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const quiz = await getQuiz(id);
  if (!quiz) {
    return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  }

  const questions: PublicQuestion[] = quiz.questions.map(({ id, text, options }) => ({
    id,
    text,
    options,
  }));

  return NextResponse.json({
    id: quiz.id,
    creatorName: quiz.creatorName,
    questions,
  });
}
