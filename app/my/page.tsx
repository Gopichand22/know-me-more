"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  getAnswered,
  getCreated,
  type AnsweredEntry,
  type CreatedEntry,
} from "@/lib/activity";

export default function MyQuizzesPage() {
  const [answered, setAnswered] = useState<AnsweredEntry[]>([]);
  const [created, setCreated] = useState<CreatedEntry[]>([]);

  useEffect(() => {
    setAnswered(getAnswered());
    setCreated(getCreated());
  }, []);

  return (
    <main className="page">
      <header className="page-head">
        <Link href="/" className="back-link">
          ← Home
        </Link>
        <h1>📋 My quizzes</h1>
        <p className="muted">All the leaderboards you created and answered, in one place.</p>
      </header>

      <section className="block">
        <h2 className="block-title">
          Quizzes I created <span className="badge">{created.length}</span>
        </h2>
        {created.length === 0 ? (
          <p className="empty">
            You haven&apos;t created a quiz yet.{" "}
            <Link href="/create" className="inline-link">
              Make one!
            </Link>
          </p>
        ) : (
          <div className="my-list">
            {created.map((q) => (
              <div key={q.id} className="card my-row">
                <div className="my-row-main">
                  <strong>{q.creatorName}&apos;s quiz</strong>
                  <span className="muted-dark">Created {new Date(q.at).toLocaleDateString()}</span>
                </div>
                <div className="my-row-actions">
                  <Link href={`/quiz/${q.id}/leaderboard`} className="btn btn-primary btn-sm">
                    🏆 Leaderboard
                  </Link>
                  <Link
                    href={`/quiz/${q.id}/manage?k=${encodeURIComponent(q.ownerKey)}`}
                    className="btn btn-ghost-dark btn-sm"
                  >
                    ⚙️ Manage
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="block">
        <h2 className="block-title">
          Quizzes I answered <span className="badge">{answered.length}</span>
        </h2>
        {answered.length === 0 ? (
          <p className="empty">You haven&apos;t answered anyone&apos;s quiz yet.</p>
        ) : (
          <div className="my-list">
            {answered.map((q) => (
              <div key={q.id} className="card my-row">
                <div className="my-row-main">
                  <strong>{q.creatorName}&apos;s quiz</strong>
                  <span className="muted-dark">
                    You scored {q.score}/{q.total}
                  </span>
                </div>
                <div className="my-row-actions">
                  <Link href={`/quiz/${q.id}/leaderboard`} className="btn btn-primary btn-sm">
                    🏆 Leaderboard
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
