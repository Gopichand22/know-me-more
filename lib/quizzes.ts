import { nanoid } from "nanoid";
import type { Row } from "@libsql/client";
import { db, dbReady } from "./db";
import type { Attempt, Question, Quiz, RetryRequest } from "./types";

// --- Row mappers (libSQL returns plain objects keyed by column name) ---

function rowToQuiz(row: Row): Quiz {
  return {
    id: String(row.id),
    creatorName: String(row.creator_name),
    questions: JSON.parse(String(row.questions)) as Question[],
    ownerKey: row.owner_key ? String(row.owner_key) : "",
    createdAt: Number(row.created_at),
  };
}

function rowToAttempt(row: Row): Attempt {
  return {
    id: Number(row.id),
    quizId: String(row.quiz_id),
    playerName: String(row.player_name),
    score: Number(row.score),
    total: Number(row.total),
    createdAt: Number(row.created_at),
  };
}

function rowToRetry(row: Row): RetryRequest {
  return {
    id: Number(row.id),
    quizId: String(row.quiz_id),
    deviceId: String(row.device_id),
    playerName: String(row.player_name),
    status: String(row.status) as RetryRequest["status"],
    createdAt: Number(row.created_at),
    resolvedAt: row.resolved_at == null ? null : Number(row.resolved_at),
  };
}

// --- Quizzes ---

/** Persist a new quiz and return its id plus the creator's secret owner key. */
export async function createQuiz(
  creatorName: string,
  questions: Question[],
): Promise<{ id: string; ownerKey: string }> {
  await dbReady;
  const id = nanoid(10);
  const ownerKey = nanoid(24);
  await db.execute({
    sql: `INSERT INTO quizzes (id, creator_name, questions, owner_key, created_at)
          VALUES (?, ?, ?, ?, ?)`,
    args: [id, creatorName, JSON.stringify(questions), ownerKey, Date.now()],
  });
  return { id, ownerKey };
}

/** True if the supplied key matches the quiz's owner key. */
export function isOwner(quiz: Quiz, key: string): boolean {
  return !!quiz.ownerKey && quiz.ownerKey === key;
}

export async function getQuiz(id: string): Promise<Quiz | null> {
  await dbReady;
  const rs = await db.execute({ sql: `SELECT * FROM quizzes WHERE id = ?`, args: [id] });
  return rs.rows[0] ? rowToQuiz(rs.rows[0]) : null;
}

// --- Attempts ---

/** Find a device's existing attempt at a quiz, if it has already played. */
export async function getAttemptByDevice(
  quizId: string,
  deviceId: string,
): Promise<Attempt | null> {
  if (!deviceId) return null;
  await dbReady;
  const rs = await db.execute({
    sql: `SELECT * FROM attempts WHERE quiz_id = ? AND device_id = ?`,
    args: [quizId, deviceId],
  });
  return rs.rows[0] ? rowToAttempt(rs.rows[0]) : null;
}

/** The map of correct answers for a quiz (revealed only after a friend submits). */
export function correctAnswers(quiz: Quiz): Record<string, number> {
  const correct: Record<string, number> = {};
  for (const q of quiz.questions) correct[q.id] = q.correctIndex;
  return correct;
}

function scoreAnswers(quiz: Quiz, answers: Record<string, number>): number {
  const correct = correctAnswers(quiz);
  let score = 0;
  for (const q of quiz.questions) {
    if (answers[q.id] === correct[q.id]) score += 1;
  }
  return score;
}

/** Score the player's answers, save a new attempt, return the result. */
export async function submitAttempt(
  quiz: Quiz,
  playerName: string,
  answers: Record<string, number>,
  deviceId: string,
): Promise<{ score: number; total: number; correct: Record<string, number> }> {
  await dbReady;
  const score = scoreAnswers(quiz, answers);
  const total = quiz.questions.length;
  await db.execute({
    sql: `INSERT INTO attempts (quiz_id, player_name, device_id, score, total, created_at)
          VALUES (?, ?, ?, ?, ?, ?)`,
    args: [quiz.id, playerName, deviceId || null, score, total, Date.now()],
  });
  return { score, total, correct: correctAnswers(quiz) };
}

/** Overwrite a device's existing attempt (used after an approved retry). */
export async function updateAttempt(
  quiz: Quiz,
  playerName: string,
  answers: Record<string, number>,
  deviceId: string,
): Promise<{ score: number; total: number; correct: Record<string, number> }> {
  await dbReady;
  const score = scoreAnswers(quiz, answers);
  const total = quiz.questions.length;
  await db.execute({
    sql: `UPDATE attempts SET player_name = ?, score = ?, total = ?, created_at = ?
          WHERE quiz_id = ? AND device_id = ?`,
    args: [playerName, score, total, Date.now(), quiz.id, deviceId],
  });
  return { score, total, correct: correctAnswers(quiz) };
}

/** Leaderboard for a quiz: best score first, ties broken by who answered earliest. */
export async function getLeaderboard(quizId: string): Promise<Attempt[]> {
  await dbReady;
  const rs = await db.execute({
    sql: `SELECT * FROM attempts WHERE quiz_id = ? ORDER BY score DESC, created_at ASC`,
    args: [quizId],
  });
  return rs.rows.map(rowToAttempt);
}

// --- Retry requests ("one more try") ---

/** The retry request for a given device on a quiz, if any. */
export async function getRetryRequest(
  quizId: string,
  deviceId: string,
): Promise<RetryRequest | null> {
  if (!deviceId) return null;
  await dbReady;
  const rs = await db.execute({
    sql: `SELECT * FROM retry_requests WHERE quiz_id = ? AND device_id = ?`,
    args: [quizId, deviceId],
  });
  return rs.rows[0] ? rowToRetry(rs.rows[0]) : null;
}

/**
 * Create a pending retry request. Returns the request, or null if the player
 * isn't allowed to ask again (a denied/used request is final).
 */
export async function createRetryRequest(
  quizId: string,
  deviceId: string,
  playerName: string,
): Promise<RetryRequest | null> {
  const existing = await getRetryRequest(quizId, deviceId);
  if (existing) {
    if (existing.status === "pending" || existing.status === "approved") return existing;
    return null;
  }
  await db.execute({
    sql: `INSERT INTO retry_requests (quiz_id, device_id, player_name, status, created_at)
          VALUES (?, ?, ?, 'pending', ?)`,
    args: [quizId, deviceId, playerName, Date.now()],
  });
  return getRetryRequest(quizId, deviceId);
}

/** All retry requests for a quiz (newest first) — for the creator's manage panel. */
export async function listRetryRequests(quizId: string): Promise<RetryRequest[]> {
  await dbReady;
  const rs = await db.execute({
    sql: `SELECT * FROM retry_requests WHERE quiz_id = ? ORDER BY created_at DESC`,
    args: [quizId],
  });
  return rs.rows.map(rowToRetry);
}

/** Creator approves or denies a pending request. Returns true if it was updated. */
export async function resolveRetryRequest(
  quizId: string,
  requestId: number,
  action: "approve" | "deny",
): Promise<boolean> {
  await dbReady;
  const status = action === "approve" ? "approved" : "denied";
  const rs = await db.execute({
    sql: `UPDATE retry_requests SET status = ?, resolved_at = ?
          WHERE id = ? AND quiz_id = ? AND status = 'pending'`,
    args: [status, Date.now(), requestId, quizId],
  });
  return rs.rowsAffected > 0;
}

/** If a device has an approved (unused) retry, mark it used and return true. */
export async function consumeApprovedRetry(quizId: string, deviceId: string): Promise<boolean> {
  await dbReady;
  const rs = await db.execute({
    sql: `UPDATE retry_requests SET status = 'used', resolved_at = ?
          WHERE quiz_id = ? AND device_id = ? AND status = 'approved'`,
    args: [Date.now(), quizId, deviceId],
  });
  return rs.rowsAffected > 0;
}
