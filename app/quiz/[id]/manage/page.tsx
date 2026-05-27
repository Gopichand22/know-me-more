"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";

interface RetryRequest {
  id: number;
  playerName: string;
  status: "pending" | "approved" | "denied" | "used";
  createdAt: number;
}

const STATUS_LABEL: Record<RetryRequest["status"], string> = {
  pending: "⏳ Waiting for you",
  approved: "✅ Approved",
  denied: "🚫 Declined",
  used: "🔁 Retried",
};

function ManageInner() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const key = useSearchParams().get("k") ?? "";

  const [creatorName, setCreatorName] = useState("");
  const [requests, setRequests] = useState<RetryRequest[]>([]);
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/quizzes/${id}/requests?key=${encodeURIComponent(key)}`,
        { cache: "no-store" },
      );
      if (res.status === 401) {
        setAuthorized(false);
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      setCreatorName(data.creatorName);
      setRequests(data.requests);
      setAuthorized(true);
    } catch {
      /* keep current state */
    }
  }, [id, key]);

  useEffect(() => {
    load();
    const t = setInterval(load, 12000);
    return () => clearInterval(t);
  }, [load]);

  async function resolve(requestId: number, action: "approve" | "deny") {
    setBusy(requestId);
    try {
      await fetch(`/api/quizzes/${id}/requests`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, requestId, action }),
      });
      await load();
    } finally {
      setBusy(null);
    }
  }

  if (authorized === false) {
    return (
      <main className="page center-page">
        <div className="hero-emoji">🔒</div>
        <h1>Not authorized</h1>
        <p className="muted">
          This management link is missing or has the wrong owner key. Use the private link from
          when you created the quiz.
        </p>
        <Link href="/" className="btn btn-primary">
          Home
        </Link>
      </main>
    );
  }

  const pending = requests.filter((r) => r.status === "pending");
  const resolved = requests.filter((r) => r.status !== "pending");

  return (
    <main className="page">
      <header className="page-head">
        <Link href={`/quiz/${id}/leaderboard`} className="back-link">
          ← Leaderboard
        </Link>
        <h1>⚙️ Manage quiz</h1>
        <p className="muted">
          {creatorName ? <>“{creatorName}&apos;s” quiz • </> : null}Approve or decline “one more
          try” requests from friends.
        </p>
      </header>

      <section className="block">
        <h2 className="block-title">
          Retry requests <span className="badge">{pending.length}</span>
        </h2>

        {requests.length === 0 ? (
          <p className="empty">No retry requests yet. 👍</p>
        ) : (
          <div className="my-list">
            {pending.map((r) => (
              <div key={r.id} className="card my-row">
                <div className="my-row-main">
                  <strong>{r.playerName}</strong>
                  <span className="muted-dark">wants to try one more time</span>
                </div>
                <div className="my-row-actions">
                  <button
                    className="btn btn-primary btn-sm"
                    disabled={busy === r.id}
                    onClick={() => resolve(r.id, "approve")}
                  >
                    Approve
                  </button>
                  <button
                    className="btn btn-ghost-dark btn-sm"
                    disabled={busy === r.id}
                    onClick={() => resolve(r.id, "deny")}
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}

            {resolved.map((r) => (
              <div key={r.id} className="card my-row dim">
                <div className="my-row-main">
                  <strong>{r.playerName}</strong>
                  <span className="muted-dark">{STATUS_LABEL[r.status]}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default function ManagePage() {
  return (
    <Suspense fallback={<main className="page center-page"><p className="muted">Loading…</p></main>}>
      <ManageInner />
    </Suspense>
  );
}
