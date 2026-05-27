"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

interface ThemeInfo {
  id: string;
  name: string;
  region: string;
  emoji: string;
  when: string;
  bg1: string;
  bg2: string;
  highlight: string;
}

const KEY_STORAGE = "kmq_admin_key";

export default function AdminPage() {
  const [keyInput, setKeyInput] = useState("");
  const [authed, setAuthed] = useState(false);
  const [themes, setThemes] = useState<ThemeInfo[]>([]);
  const [current, setCurrent] = useState<string>("default");
  const [suggested, setSuggested] = useState<string>("default");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  const fetchThemes = useCallback(async (key: string) => {
    const res = await fetch(`/api/admin/theme?key=${encodeURIComponent(key)}`);
    if (!res.ok) {
      throw new Error("unauthorized");
    }
    const data = await res.json();
    setThemes(data.themes);
    setCurrent(data.current);
    setSuggested(data.suggestedToday);
    setAuthed(true);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(KEY_STORAGE);
    if (saved) {
      setKeyInput(saved);
      fetchThemes(saved).catch(() => localStorage.removeItem(KEY_STORAGE));
    }
  }, [fetchThemes]);

  async function login() {
    setError(null);
    try {
      await fetchThemes(keyInput.trim());
      localStorage.setItem(KEY_STORAGE, keyInput.trim());
    } catch {
      setError("Invalid admin key.");
    }
  }

  async function apply(themeId: string) {
    setSaving(themeId);
    setError(null);
    try {
      const res = await fetch("/api/admin/theme", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: keyInput.trim(), theme: themeId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCurrent(data.current);
      // Reload so the new theme is applied app-wide (it's set in the layout).
      window.location.reload();
    } catch {
      setError("Couldn't update the theme.");
      setSaving(null);
    }
  }

  if (!authed) {
    return (
      <main className="page center-page">
        <div className="hero-emoji">🛠️</div>
        <h1>Admin</h1>
        <p className="muted">Enter the admin key to manage the app theme.</p>
        <label className="field">
          <span className="field-label">Admin key</span>
          <input
            className="input"
            type="password"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && login()}
          />
        </label>
        {error && <p className="error">⚠️ {error}</p>}
        <button className="btn btn-primary btn-block" onClick={login}>
          Unlock
        </button>
        <Link href="/" className="muted-link">
          ← Back home
        </Link>
      </main>
    );
  }

  return (
    <main className="page">
      <header className="page-head">
        <Link href="/" className="back-link">
          ← Home
        </Link>
        <h1>🎨 App theme</h1>
        <p className="muted">
          Pick a festival theme for everyone, or use <strong>Auto</strong> to follow the calendar.
        </p>
      </header>

      {error && <p className="error">⚠️ {error}</p>}

      <button
        className={`card theme-card auto-card ${current === "auto" ? "theme-active" : ""}`}
        onClick={() => apply("auto")}
        disabled={saving !== null}
      >
        <span className="theme-emoji">🗓️</span>
        <span className="theme-meta">
          <strong>Auto (by date)</strong>
          <span className="muted-dark">
            Today suggests: {themes.find((t) => t.id === suggested)?.name ?? "Classic"}
          </span>
        </span>
        {current === "auto" && <span className="theme-tick">✓ Active</span>}
      </button>

      <div className="theme-grid">
        {themes.map((t) => (
          <button
            key={t.id}
            className={`card theme-card ${current === t.id ? "theme-active" : ""}`}
            style={{ background: `linear-gradient(135deg, ${t.bg1}, ${t.bg2})` }}
            onClick={() => apply(t.id)}
            disabled={saving !== null}
          >
            <span className="theme-emoji">{t.emoji}</span>
            <span className="theme-meta">
              <strong style={{ color: "#fff" }}>{t.name}</strong>
              <span style={{ color: "rgba(255,255,255,0.85)" }}>
                {t.region} • {t.when}
              </span>
            </span>
            {current === t.id && (
              <span className="theme-tick" style={{ color: t.highlight }}>
                ✓ Active
              </span>
            )}
          </button>
        ))}
      </div>
    </main>
  );
}
