import { createClient, type Client } from "@libsql/client";
import { mkdirSync } from "node:fs";
import path from "node:path";

// In production set TURSO_DATABASE_URL (+ TURSO_AUTH_TOKEN) to a Turso database.
// Locally, with no env set, we fall back to a libSQL file under ./data so dev
// works with zero configuration.
function makeClient(): Client {
  const url = process.env.TURSO_DATABASE_URL;
  if (url) {
    return createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  }
  const dataDir = path.join(process.cwd(), "data");
  mkdirSync(dataDir, { recursive: true });
  return createClient({ url: `file:${path.join(dataDir, "quiz.db")}` });
}

// Reuse the client + a single schema-init promise across hot-reloads / invocations.
const globalForDb = globalThis as unknown as {
  __quizClient?: Client;
  __quizReady?: Promise<void>;
};

export const db: Client = globalForDb.__quizClient ?? (globalForDb.__quizClient = makeClient());

async function initSchema(client: Client): Promise<void> {
  await client.execute(`
    CREATE TABLE IF NOT EXISTS quizzes (
      id           TEXT PRIMARY KEY,
      creator_name TEXT NOT NULL,
      questions    TEXT NOT NULL,
      owner_key    TEXT,
      created_at   INTEGER NOT NULL
    );
  `);
  await client.execute(`
    CREATE TABLE IF NOT EXISTS attempts (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      quiz_id     TEXT NOT NULL,
      player_name TEXT NOT NULL,
      device_id   TEXT,
      score       INTEGER NOT NULL,
      total       INTEGER NOT NULL,
      created_at  INTEGER NOT NULL
    );
  `);
  await client.execute(`
    CREATE TABLE IF NOT EXISTS retry_requests (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      quiz_id     TEXT NOT NULL,
      device_id   TEXT NOT NULL,
      player_name TEXT NOT NULL,
      status      TEXT NOT NULL,
      created_at  INTEGER NOT NULL,
      resolved_at INTEGER
    );
  `);
  await client.execute(`
    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  // Best-effort migrations for databases created before these columns existed.
  for (const sql of [
    `ALTER TABLE attempts ADD COLUMN device_id TEXT;`,
    `ALTER TABLE quizzes ADD COLUMN owner_key TEXT;`,
  ]) {
    try {
      await client.execute(sql);
    } catch {
      /* column already exists */
    }
  }

  await client.execute(`CREATE INDEX IF NOT EXISTS idx_attempts_quiz ON attempts(quiz_id);`);
  await client.execute(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_attempts_device ON attempts(quiz_id, device_id);`,
  );
  await client.execute(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_retry_device ON retry_requests(quiz_id, device_id);`,
  );
}

/** Awaited by data-access functions before their first query to ensure the schema exists. */
export const dbReady: Promise<void> =
  globalForDb.__quizReady ?? (globalForDb.__quizReady = initSchema(db));
