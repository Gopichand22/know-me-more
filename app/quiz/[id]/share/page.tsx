"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { getOwnerKey } from "@/lib/activity";
import YouTubeCta from "@/app/components/YouTubeCta";

export default function SharePage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [origin, setOrigin] = useState("");
  const [copied, setCopied] = useState(false);
  const [ownerKey, setOwnerKey] = useState<string | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
    setOwnerKey(getOwnerKey(id));
  }, [id]);

  const playUrl = origin ? `${origin}/quiz/${id}` : "";
  const shareText = "Take my quiz and see if you really know me! 🤔";
  // Message used by apps that take a single text blob (WhatsApp, SMS, email).
  const shareMsg = `${shareText}\n${playUrl}`;

  // Robust copy: try the async Clipboard API, then fall back to a hidden textarea
  // (works on http:// LAN, older browsers, etc.). Always gives visible feedback.
  async function copy() {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(playUrl);
        ok = true;
      }
    } catch {
      /* fall through to the manual method */
    }
    if (!ok) {
      try {
        const ta = document.createElement("textarea");
        ta.value = playUrl;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        ok = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    setCopied(ok);
    setTimeout(() => setCopied(false), 2000);
  }

  // Native share sheet when supported (mobile / HTTPS); otherwise copy the link.
  async function nativeShare() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "How well do you know me?", text: shareText, url: playUrl });
      } catch {
        /* user dismissed the sheet — no-op */
      }
    } else {
      copy();
    }
  }

  const canNativeShare = typeof navigator !== "undefined" && !!navigator.share;
  const enc = encodeURIComponent;
  const shareTargets = [
    { label: "WhatsApp", emoji: "💬", className: "sh-whatsapp", href: `https://wa.me/?text=${enc(shareMsg)}` },
    { label: "Telegram", emoji: "✈️", className: "sh-telegram", href: `https://t.me/share/url?url=${enc(playUrl)}&text=${enc(shareText)}` },
    { label: "X", emoji: "𝕏", className: "sh-x", href: `https://twitter.com/intent/tweet?text=${enc(shareText)}&url=${enc(playUrl)}` },
    { label: "Email", emoji: "✉️", className: "sh-email", href: `mailto:?subject=${enc("Take my quiz!")}&body=${enc(shareMsg)}` },
  ];

  return (
    <main className="page center-page">
      <div className="hero-emoji">🎉</div>
      <h1>Your quiz is ready!</h1>
      <p className="muted">Send this link to your friends and see who knows you best.</p>

      <div className="share-box">
        <input
          className="input share-input"
          type="text"
          readOnly
          value={playUrl}
          onFocus={(e) => e.currentTarget.select()}
        />
        <button className="btn btn-primary" onClick={copy}>
          {copied ? "Copied! ✓" : "Copy"}
        </button>
      </div>

      {/* Direct share buttons — these work in every browser, even over http on a phone. */}
      <div className="share-targets">
        {canNativeShare && (
          <button className="share-target sh-native" onClick={nativeShare}>
            <span className="share-target-emoji">📤</span>
            Share
          </button>
        )}
        {shareTargets.map((t) => (
          <a
            key={t.label}
            className={`share-target ${t.className}`}
            href={t.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="share-target-emoji">{t.emoji}</span>
            {t.label}
          </a>
        ))}
      </div>

      <div className="link-row">
        <Link href={`/quiz/${id}/leaderboard`} className="btn btn-ghost">
          🏆 View leaderboard
        </Link>
        <Link href={`/quiz/${id}`} className="btn btn-ghost">
          👀 Preview quiz
        </Link>
      </div>

      {ownerKey && (
        <p className="owner-note">
          🔑 Keep this private link to approve “one more try” requests:{" "}
          <Link href={`/quiz/${id}/manage?k=${encodeURIComponent(ownerKey)}`} className="inline-link">
            Manage quiz
          </Link>
          <br />
          You can always find it again under{" "}
          <Link href="/my" className="inline-link">
            My quizzes
          </Link>
          .
        </p>
      )}

      <YouTubeCta message="While you wait — subscribe to my YouTube! 🎬" />

      <Link href="/" className="muted-link">
        Make another quiz
      </Link>
    </main>
  );
}
