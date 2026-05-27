import { NextResponse } from "next/server";
import { createRetryRequest, getQuiz, getRetryRequest } from "@/lib/quizzes";

export const runtime = "nodejs";

/** A player polls this to learn whether their "one more try" was approved. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const deviceId = new URL(request.url).searchParams.get("deviceId") ?? "";
  const req = await getRetryRequest(id, deviceId);
  return NextResponse.json({ status: req?.status ?? "none" });
}

interface RetryBody {
  deviceId?: unknown;
  playerName?: unknown;
}

/** A player asks the creator for one more attempt. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!(await getQuiz(id))) {
    return NextResponse.json({ error: "Quiz not found." }, { status: 404 });
  }

  let body: RetryBody;
  try {
    body = (await request.json()) as RetryBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const deviceId = typeof body.deviceId === "string" ? body.deviceId.trim() : "";
  const playerName = typeof body.playerName === "string" ? body.playerName.trim() : "";
  if (!deviceId) {
    return NextResponse.json({ error: "Missing device id." }, { status: 400 });
  }

  const req = await createRetryRequest(id, deviceId, playerName.slice(0, 60) || "Anonymous");
  if (!req) {
    return NextResponse.json(
      { error: "Your previous request was already decided.", status: "denied" },
      { status: 409 },
    );
  }
  return NextResponse.json({ status: req.status }, { status: 201 });
}
