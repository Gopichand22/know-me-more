"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { addAnswered, getDeviceId } from "@/lib/activity";
import YouTubeCta from "@/app/components/YouTubeCta";

interface PublicQuestion {
  id: string;
  text: string;
  options: string[];
}

interface QuizData {
  id: string;
  creatorName: string;
  questions: PublicQuestion[];
}

interface Result {
  score: number;
  total: number;
  correct: Record<string, number>;
}

type Stage = "loading" | "notfound" | "name" | "playing" | "submitting" | "result";
type RetryStatus = "none" | "pending" | "approved" | "denied" | "used" | null;

interface SavedPlay {
  result: Result;
  answers: Record<string, number>;
  playerName?: string;
}

const playKey = (quizId: string) => `kmq_result_${quizId}`;

function loadSavedPlay(quizId: string): SavedPlay | null {
  try {
    const raw = localStorage.getItem(playKey(quizId));
    return raw ? (JSON.parse(raw) as SavedPlay) : null;
  } catch {
    return null;
  }
}

function saveplay(quizId: string, play: SavedPlay) {
  try {
    localStorage.setItem(playKey(quizId), JSON.stringify(play));
  } catch {
    /* storage unavailable — server still enforces one attempt per device */
  }
}

export default function PlayPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [stage, setStage] = useState<Stage>("loading");
  const [playerName, setPlayerName] = useState("");
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [alreadyPlayed, setAlreadyPlayed] = useState(false);
  const [retryStatus, setRetryStatus] = useState<RetryStatus>(null);
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/quizzes/${id}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("not found");
        return res.json();
      })
      .then((data: QuizData) => {
        setQuiz(data);
        // If this device already played, jump straight to the saved result.
        const saved = loadSavedPlay(id);
        if (saved) {
          setResult(saved.result);
          setAnswers(saved.answers);
          if (saved.playerName) setPlayerName(saved.playerName);
          setAlreadyPlayed(true);
          setStage("result");
          // Keep "My quizzes" up to date even for plays recorded earlier.
          addAnswered({
            id,
            creatorName: data.creatorName,
            score: saved.result.score,
            total: saved.result.total,
            at: Date.now(),
          });
        } else {
          setStage("name");
        }
      })
      .catch(() => setStage("notfound"));
  }, [id]);

  // While viewing a result we've already played, poll the creator's retry decision.
  const refreshRetry = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/quizzes/${id}/retry?deviceId=${encodeURIComponent(getDeviceId())}`,
        { cache: "no-store" },
      );
      const data = await res.json();
      setRetryStatus(data.status as RetryStatus);
    } catch {
      /* leave status as-is */
    }
  }, [id]);

  useEffect(() => {
    if (stage !== "result" || !alreadyPlayed) return;
    refreshRetry();
    const t = setInterval(refreshRetry, 8000);
    return () => clearInterval(t);
  }, [stage, alreadyPlayed, refreshRetry]);

  function pick(questionId: string, optionIndex: number) {
    setAnswers((a) => ({ ...a, [questionId]: optionIndex }));
    // Briefly highlight the choice, then advance.
    setTimeout(() => {
      if (!quiz) return;
      if (current < quiz.questions.length - 1) {
        setCurrent((c) => c + 1);
      } else {
        submit({ ...answers, [questionId]: optionIndex });
      }
    }, 220);
  }

  async function submit(finalAnswers: Record<string, number>) {
    if (!quiz) return;
    setStage("submitting");
    setError(null);
    try {
      const res = await fetch(`/api/quizzes/${id}/attempts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerName: playerName.trim(),
          answers: finalAnswers,
          deviceId: getDeviceId(),
        }),
      });
      const data = await res.json();
      const name = playerName.trim();

      // 409 => this device already played; show its recorded result.
      if (res.status === 409 && data.alreadyPlayed) {
        const r: Result = { score: data.score, total: data.total, correct: data.correct };
        setResult(r);
        setAlreadyPlayed(true);
        saveplay(id, { result: r, answers: finalAnswers, playerName: name });
        addAnswered({ id, creatorName: quiz.creatorName, score: r.score, total: r.total, at: Date.now() });
        setStage("result");
        return;
      }
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        setStage("playing");
        return;
      }
      const r: Result = data;
      setResult(r);
      setAlreadyPlayed(true);
      // If this submission was the approved second chance, it's now used up.
      if (retryStatus === "approved") setRetryStatus("used");
      saveplay(id, { result: r, answers: finalAnswers, playerName: name });
      addAnswered({ id, creatorName: quiz.creatorName, score: r.score, total: r.total, at: Date.now() });
      setStage("result");
    } catch {
      setError("Couldn't submit your answers. Please try again.");
      setStage("playing");
    }
  }

  // Player asks the creator for one more attempt.
  async function requestRetry() {
    setRequesting(true);
    setRetryStatus("pending"); // optimistic
    try {
      const res = await fetch(`/api/quizzes/${id}/retry`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId: getDeviceId(), playerName: playerName.trim() }),
      });
      const data = await res.json();
      setRetryStatus((data.status as RetryStatus) ?? "pending");
    } catch {
      setRetryStatus("none");
    } finally {
      setRequesting(false);
    }
  }

  // Creator approved — let them answer once more (the server overwrites their score).
  function playAgain() {
    setAnswers({});
    setCurrent(0);
    setError(null);
    setAlreadyPlayed(false);
    setStage("playing");
  }

  if (stage === "loading") {
    return (
      <main className="page center-page">
        <p className="muted">Loading quiz…</p>
      </main>
    );
  }

  if (stage === "notfound" || !quiz) {
    return (
      <main className="page center-page">
        <div className="hero-emoji">🤷</div>
        <h1>Quiz not found</h1>
        <p className="muted">This quiz link doesn&apos;t seem to exist.</p>
        <Link href="/" className="btn btn-primary">
          Make your own quiz
        </Link>
      </main>
    );
  }

  if (stage === "name") {
    return (
      <main className="page center-page">
        <div className="hero-emoji">🤔</div>
        <h1>
          Do you know <span className="accent">{quiz.creatorName}</span>?
        </h1>
        <p className="muted">
          {quiz.questions.length} question{quiz.questions.length !== 1 ? "s" : ""} • Guess{" "}
          {quiz.creatorName}&apos;s answers!
        </p>
        <label className="field">
          <span className="field-label">Your name</span>
          <input
            className="input"
            type="text"
            placeholder="e.g. Sam"
            value={playerName}
            maxLength={60}
            onChange={(e) => setPlayerName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && playerName.trim()) setStage("playing");
            }}
          />
        </label>
        {error && <p className="error">⚠️ {error}</p>}
        <button
          className="btn btn-primary btn-lg btn-block"
          disabled={!playerName.trim()}
          onClick={() => setStage("playing")}
        >
          Start guessing →
        </button>
      </main>
    );
  }

  if (stage === "submitting") {
    return (
      <main className="page center-page">
        <p className="muted">Scoring your answers…</p>
      </main>
    );
  }

  if (stage === "result" && result) {
    const pct = Math.round((result.score / result.total) * 100);
    const verdict =
      pct === 100
        ? "Perfect score! You're a true friend! 🏅"
        : pct >= 70
          ? "Pretty impressive! 🎉"
          : pct >= 40
            ? "Not bad — room to learn more! 🙂"
            : "Hmm, time to hang out more! 😅";
    // Don't reveal the correct answers while a second chance is still on the table —
    // only once the retry has been used or declined (or while we're still checking).
    const answersRevealed = retryStatus === "denied" || retryStatus === "used";
    return (
      <main className="page center-page">
        <div className="hero-emoji">🏆</div>
        <h1>
          {result.score} / {result.total}
        </h1>
        <p className="score-pct">{pct}%</p>
        <p className="muted">{verdict}</p>

        {alreadyPlayed && (
          <div className="retry-box">
            {retryStatus === "approved" ? (
              <>
                <p className="retry-msg">🎉 {quiz.creatorName} approved one more try!</p>
                <button className="btn btn-secondary btn-block" onClick={playAgain}>
                  Play one more time →
                </button>
              </>
            ) : retryStatus === "pending" ? (
              <p className="retry-msg muted">
                ⏳ Waiting for {quiz.creatorName} to approve your “one more try”…
              </p>
            ) : retryStatus === "denied" ? (
              <p className="retry-msg muted">🚫 Your request was declined — that&apos;s the end!</p>
            ) : retryStatus === "used" ? (
              <p className="retry-msg muted">You&apos;ve already used your one extra try.</p>
            ) : retryStatus === "none" ? (
              <>
                <p className="retry-msg muted">You&apos;ve already played on this device.</p>
                <button
                  className="btn btn-ghost btn-block"
                  onClick={requestRetry}
                  disabled={requesting}
                >
                  🙏 Ask {quiz.creatorName} for one more try
                </button>
              </>
            ) : (
              <p className="retry-msg muted">You&apos;ve already played on this device.</p>
            )}
          </div>
        )}

        {answersRevealed ? (
          <div className="review">
            {quiz.questions.map((q) => {
              const mine = answers[q.id];
              const right = result.correct[q.id];
              const correct = mine === right;
              return (
                <div key={q.id} className={`review-item ${correct ? "ok" : "no"}`}>
                  <p className="review-q">{q.text}</p>
                  <p className="review-line">
                    {correct ? "✅" : "❌"} You guessed:{" "}
                    <strong>{q.options[mine] ?? "—"}</strong>
                  </p>
                  {!correct && (
                    <p className="review-line muted">
                      ✔️ {quiz.creatorName}: <strong>{q.options[right]}</strong>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="hidden-answers">
            🙈 Answers are hidden in case you get a second chance.
          </p>
        )}

        <Link href={`/quiz/${id}/leaderboard`} className="btn btn-primary btn-lg btn-block">
          🏆 See the leaderboard
        </Link>

        <YouTubeCta message="Had fun? Subscribe to my YouTube! 🎬" />

        <Link href="/" className="muted-link">
          Make your own quiz
        </Link>
      </main>
    );
  }

  // stage === "playing"
  const q = quiz.questions[current];
  const progress = ((current + (answers[q.id] !== undefined ? 1 : 0)) / quiz.questions.length) * 100;

  return (
    <main className="page">
      <div className="progress">
        <div className="progress-bar" style={{ width: `${progress}%` }} />
      </div>
      <p className="q-counter">
        Question {current + 1} of {quiz.questions.length}
      </p>

      {/* Keying the card by question id remounts the buttons each question, so the
          previously clicked button never keeps its focus highlight at the same spot. */}
      <div className="card play-card" key={q.id}>
        <h2 className="play-q">{q.text}</h2>
        <div className="options">
          {q.options.map((opt, oi) => (
            <button
              key={`${q.id}-${oi}`}
              className={`option play-option ${answers[q.id] === oi ? "option-selected" : ""}`}
              onClick={(e) => {
                e.currentTarget.blur();
                pick(q.id, oi);
              }}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {current > 0 && (
        <button className="btn btn-ghost btn-sm" onClick={() => setCurrent((c) => c - 1)}>
          ← Back
        </button>
      )}
      {error && <p className="error">⚠️ {error}</p>}
    </main>
  );
}
