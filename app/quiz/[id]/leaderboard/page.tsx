"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import YouTubeCta from "@/app/components/YouTubeCta";

interface Entry {
  id: number;
  playerName: string;
  score: number;
  total: number;
  createdAt: number;
}

interface LeaderboardData {
  creatorName: string;
  total: number;
  leaderboard: Entry[];
}

const MEDALS = ["🥇", "🥈", "🥉"];

export default function LeaderboardPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [data, setData] = useState<LeaderboardData | null>(null);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/quizzes/${id}/attempts`, { cache: "no-store" });
      if (!res.ok) {
        setNotFound(true);
        return;
      }
      setData(await res.json());
    } catch {
      /* keep showing whatever we have */
    }
  }, [id]);

  useEffect(() => {
    load();
    const t = setInterval(load, 15000); // refresh so new scores appear
    return () => clearInterval(t);
  }, [load]);

  if (notFound) {
    return (
      <main className="page center-page">
        <div className="hero-emoji">🤷</div>
        <h1>Quiz not found</h1>
        <Link href="/" className="btn btn-primary">
          Make your own quiz
        </Link>
      </main>
    );
  }

  return (
    <main className="page">
      <header className="page-head center">
        <div className="hero-emoji">🏆</div>
        <h1>Leaderboard</h1>
        {data && (
          <p className="muted">
            Who knows <span className="accent">{data.creatorName}</span> best?
          </p>
        )}
      </header>

      {!data ? (
        <p className="muted center-text">Loading…</p>
      ) : data.leaderboard.length === 0 ? (
        <p className="empty">No one has played yet. Share your link to get started! 🚀</p>
      ) : (
        <ol className="leaderboard">
          {data.leaderboard.map((entry, i) => (
            <li key={entry.id} className={`lb-row ${i < 3 ? "lb-top" : ""}`}>
              <span className="lb-rank">{MEDALS[i] ?? i + 1}</span>
              <span className="lb-name">{entry.playerName}</span>
              <span className="lb-score">
                {entry.score}
                <span className="lb-total">/{entry.total}</span>
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className="link-row">
        <button className="btn btn-ghost" onClick={load}>
          🔄 Refresh
        </button>
        <Link href={`/quiz/${id}`} className="btn btn-ghost">
          🎯 Play this quiz
        </Link>
      </div>

      <YouTubeCta message="Subscribe to my YouTube for more fun! 🎬" />

      <Link href="/" className="muted-link">
        Make your own quiz
      </Link>
    </main>
  );
}
