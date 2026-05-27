import Link from "next/link";
import YouTubeCta from "./components/YouTubeCta";

export default function HomePage() {
  return (
    <main className="hero">
      <div className="hero-emoji">🤔</div>
      <h1 className="hero-title">
        How Well Do You <span className="accent">Know Me?</span>
      </h1>
      <p className="hero-subtitle">
        Build a quick quiz about <strong>you</strong>, share the link with friends, and find out
        who really knows you best. 🏆
      </p>

      <Link href="/create" className="btn btn-primary btn-lg">
        🎉 Create my quiz
      </Link>

      <div className="link-row">
        <Link href="/my" className="btn btn-ghost">
          📋 My quizzes
        </Link>
      </div>

      <ol className="steps">
        <li>
          <span className="step-num">1</span>
          <span>Pick fun questions and choose your own answers.</span>
        </li>
        <li>
          <span className="step-num">2</span>
          <span>Share your personal quiz link with friends.</span>
        </li>
        <li>
          <span className="step-num">3</span>
          <span>Watch them climb the leaderboard as they guess!</span>
        </li>
      </ol>

      <YouTubeCta message="Like this app? Subscribe to my YouTube! 🎬" />

      <Link href="/admin" className="muted-link admin-link">
        🛠️ Admin
      </Link>
    </main>
  );
}
