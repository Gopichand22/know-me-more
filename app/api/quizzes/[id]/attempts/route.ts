import { NextResponse } from "next/server";
import {
  consumeApprovedRetry,
  correctAnswers,
  getAttemptByDevice,
  getLeaderboard,
  getQuiz,
  submitAttempt,
  updateAttempt,
} from "@/lib/quizzes";

export const runtime = "nodejs";

/** GET the leaderboard for a quiz. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const quiz = await getQuiz(id);
  if (!quiz) {
    return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  }
  return NextResponse.json({
    creatorName: quiz.creatorName,
    total: quiz.questions.length,
    leaderboard: await getLeaderboard(id),
  });
}

interface AttemptBody {
  playerName?: unknown;
  answers?: unknown;
  deviceId?: unknown;
}

/** POST a friend's answers; scored server-side against the creator's picks. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const quiz = await getQuiz(id);
  if (!quiz) {
    return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  }

  let body: AttemptBody;
  try {
    body = (await request.json()) as AttemptBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const playerName = typeof body.playerName === "string" ? body.playerName.trim() : "";
  if (!playerName) {
    return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
  }

  const deviceId = typeof body.deviceId === "string" ? body.deviceId.trim() : "";

  // One attempt per device — unless the creator approved a "one more try", in which
  // case we overwrite the previous attempt with the new answers.
  const existing = await getAttemptByDevice(id, deviceId);
  const hasApprovedRetry = existing ? await consumeApprovedRetry(id, deviceId) : false;
  if (existing && !hasApprovedRetry) {
    return NextResponse.json(
      {
        error: "This device has already played this quiz.",
        alreadyPlayed: true,
        score: existing.score,
        total: existing.total,
        correct: correctAnswers(quiz),
      },
      { status: 409 },
    );
  }

  // Normalize answers into { questionId: optionIndex }.
  const answers: Record<string, number> = {};
  if (body.answers && typeof body.answers === "object") {
    for (const [key, value] of Object.entries(body.answers as Record<string, unknown>)) {
      const n = Number(value);
      if (Number.isInteger(n)) answers[key] = n;
    }
  }

  try {
    const result = hasApprovedRetry
      ? await updateAttempt(quiz, playerName.slice(0, 60), answers, deviceId)
      : await submitAttempt(quiz, playerName.slice(0, 60), answers, deviceId);
    return NextResponse.json(result, { status: 201 });
  } catch {
    // Unique-index race: another request from this device just landed first.
    const prior = await getAttemptByDevice(id, deviceId);
    return NextResponse.json(
      {
        error: "This device has already played this quiz.",
        alreadyPlayed: true,
        score: prior?.score ?? 0,
        total: prior?.total ?? quiz.questions.length,
        correct: correctAnswers(quiz),
      },
      { status: 409 },
    );
  }
}
