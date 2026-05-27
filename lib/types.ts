// Shared data shapes used across the app.

/** A single quiz question with its answer options and the creator's correct pick. */
export interface Question {
  id: string;
  text: string;
  options: string[];
  /** Index into `options` that the creator selected as the true answer. */
  correctIndex: number;
}

/** A question as sent to friends who are playing — the answer is stripped out. */
export type PublicQuestion = Omit<Question, "correctIndex">;

/** A quiz as stored in the database. */
export interface Quiz {
  id: string;
  creatorName: string;
  questions: Question[];
  /** Secret token the creator uses to manage the quiz (never sent to players). */
  ownerKey: string;
  createdAt: number;
}

/** A player's request to the creator to try a quiz one more time. */
export interface RetryRequest {
  id: number;
  quizId: string;
  deviceId: string;
  playerName: string;
  status: "pending" | "approved" | "denied" | "used";
  createdAt: number;
  resolvedAt: number | null;
}

/** One friend's attempt at a quiz. */
export interface Attempt {
  id: number;
  quizId: string;
  playerName: string;
  score: number;
  total: number;
  createdAt: number;
}
