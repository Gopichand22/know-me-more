import { NextResponse } from "next/server";
import {
  getQuiz,
  isOwner,
  listRetryRequests,
  resolveRetryRequest,
} from "@/lib/quizzes";

export const runtime = "nodejs";

/** The creator lists retry requests for their quiz (owner key required). */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const quiz = await getQuiz(id);
  if (!quiz) {
    return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  }

  const key = new URL(request.url).searchParams.get("key") ?? "";
  if (!isOwner(quiz, key)) {
    return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  }

  return NextResponse.json({
    creatorName: quiz.creatorName,
    requests: await listRetryRequests(id),
  });
}

interface ResolveBody {
  key?: unknown;
  requestId?: unknown;
  action?: unknown;
}

/** The creator approves or denies a pending retry request. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const quiz = await getQuiz(id);
  if (!quiz) {
    return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  }

  let body: ResolveBody;
  try {
    body = (await request.json()) as ResolveBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const key = typeof body.key === "string" ? body.key : "";
  if (!isOwner(quiz, key)) {
    return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  }

  const requestId = Number(body.requestId);
  const action = body.action === "approve" ? "approve" : body.action === "deny" ? "deny" : null;
  if (!Number.isInteger(requestId) || !action) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const ok = await resolveRetryRequest(id, requestId, action);
  if (!ok) {
    return NextResponse.json(
      { error: "That request was already decided." },
      { status: 409 },
    );
  }
  return NextResponse.json({ ok: true });
}
