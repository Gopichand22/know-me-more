"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CATEGORIES, PRESET_COUNT, PRESET_QUESTIONS } from "@/lib/questions";
import { addCreated } from "@/lib/activity";

const MAX_RESULTS = 80; // cap rendered chips so big categories stay snappy

interface DraftQuestion {
  uid: string;
  presetId?: string;
  text: string;
  options: string[];
  correctIndex: number; // -1 until the creator picks their answer
  custom: boolean;
}

const MAX_QUESTIONS = 10;

let uidCounter = 0;
const nextUid = () => `d${uidCounter++}`;

export default function CreatePage() {
  const router = useRouter();
  const [creatorName, setCreatorName] = useState("");
  const [drafts, setDrafts] = useState<DraftQuestion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [activeCategory, setActiveCategory] = useState(CATEGORIES[0].id);
  const [search, setSearch] = useState("");

  const usedPresetIds = useMemo(
    () => new Set(drafts.map((d) => d.presetId).filter(Boolean)),
    [drafts],
  );

  // Presets shown in the picker: filtered by the active category + search text.
  const visiblePresets = useMemo(() => {
    const term = search.trim().toLowerCase();
    const pool = term
      ? PRESET_QUESTIONS // search spans all categories
      : PRESET_QUESTIONS.filter((p) => p.category === activeCategory);
    const matched = term ? pool.filter((p) => p.text.toLowerCase().includes(term)) : pool;
    return matched.slice(0, MAX_RESULTS);
  }, [activeCategory, search]);

  const activeMeta = CATEGORIES.find((c) => c.id === activeCategory);

  function addPreset(presetId: string) {
    if (drafts.length >= MAX_QUESTIONS) return;
    const preset = PRESET_QUESTIONS.find((p) => p.id === presetId);
    if (!preset || usedPresetIds.has(presetId)) return;
    setDrafts((d) => [
      ...d,
      {
        uid: nextUid(),
        presetId: preset.id,
        text: preset.text,
        options: [...preset.options],
        correctIndex: -1,
        custom: false,
      },
    ]);
  }

  function addCustom() {
    if (drafts.length >= MAX_QUESTIONS) return;
    setDrafts((d) => [
      ...d,
      { uid: nextUid(), text: "", options: ["", ""], correctIndex: -1, custom: true },
    ]);
  }

  function update(uid: string, patch: Partial<DraftQuestion>) {
    setDrafts((d) => d.map((q) => (q.uid === uid ? { ...q, ...patch } : q)));
  }

  function removeQuestion(uid: string) {
    setDrafts((d) => d.filter((q) => q.uid !== uid));
  }

  function editOption(uid: string, optIdx: number, value: string) {
    setDrafts((d) =>
      d.map((q) =>
        q.uid === uid
          ? { ...q, options: q.options.map((o, i) => (i === optIdx ? value : o)) }
          : q,
      ),
    );
  }

  function addOption(uid: string) {
    setDrafts((d) =>
      d.map((q) => (q.uid === uid ? { ...q, options: [...q.options, ""] } : q)),
    );
  }

  function removeOption(uid: string, optIdx: number) {
    setDrafts((d) =>
      d.map((q) => {
        if (q.uid !== uid || q.options.length <= 2) return q;
        const options = q.options.filter((_, i) => i !== optIdx);
        let correctIndex = q.correctIndex;
        if (correctIndex === optIdx) correctIndex = -1;
        else if (correctIndex > optIdx) correctIndex -= 1;
        return { ...q, options, correctIndex };
      }),
    );
  }

  async function handleSubmit() {
    setError(null);

    if (!creatorName.trim()) {
      setError("Please enter your name first.");
      return;
    }
    if (drafts.length === 0) {
      setError("Add at least one question to your quiz.");
      return;
    }
    for (let i = 0; i < drafts.length; i++) {
      const q = drafts[i];
      if (!q.text.trim()) {
        setError(`Question ${i + 1} needs some text.`);
        return;
      }
      if (q.options.filter((o) => o.trim()).length < 2) {
        setError(`Question ${i + 1} needs at least 2 filled-in options.`);
        return;
      }
      if (q.correctIndex < 0 || !q.options[q.correctIndex]?.trim()) {
        setError(`Choose your own answer for question ${i + 1}.`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creatorName: creatorName.trim(),
          questions: drafts.map((q) => ({
            text: q.text.trim(),
            options: q.options.map((o) => o.trim()).filter(Boolean),
            correctIndex: q.correctIndex,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        setSubmitting(false);
        return;
      }
      // Remember this quiz on the device so it shows under "My quizzes".
      addCreated({
        id: data.id,
        creatorName: creatorName.trim(),
        ownerKey: data.ownerKey,
        at: Date.now(),
      });
      router.push(`/quiz/${data.id}/share`);
    } catch {
      setError("Couldn't reach the server. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <main className="page">
      <header className="page-head">
        <Link href="/" className="back-link">
          ← Home
        </Link>
        <h1>Build your quiz</h1>
        <p className="muted">
          Pick a few questions, choose <strong>your own</strong> answers, then share it!
        </p>
      </header>

      <label className="field">
        <span className="field-label">Your name</span>
        <input
          className="input"
          type="text"
          placeholder="e.g. Alex"
          value={creatorName}
          maxLength={60}
          onChange={(e) => setCreatorName(e.target.value)}
        />
      </label>

      <section className="block">
        <h2 className="block-title">
          Your questions{" "}
          <span className="badge">
            {drafts.length}/{MAX_QUESTIONS}
          </span>
        </h2>

        {drafts.length === 0 && (
          <p className="empty">No questions yet — add some from below 👇</p>
        )}

        <div className="draft-list">
          {drafts.map((q, qi) => (
            <div key={q.uid} className="card draft">
              <div className="draft-head">
                <span className="draft-index">Q{qi + 1}</span>
                {q.custom ? (
                  <input
                    className="input draft-text-input"
                    type="text"
                    placeholder="Type your question…"
                    value={q.text}
                    maxLength={140}
                    onChange={(e) => update(q.uid, { text: e.target.value })}
                  />
                ) : (
                  <span className="draft-text">{q.text}</span>
                )}
                <button
                  className="icon-btn"
                  title="Remove question"
                  onClick={() => removeQuestion(q.uid)}
                >
                  ✕
                </button>
              </div>

              <p className="hint">Tap your answer:</p>
              <div className="options">
                {q.options.map((opt, oi) => (
                  <div key={oi} className="option-row">
                    <button
                      type="button"
                      className={`option ${q.correctIndex === oi ? "option-selected" : ""}`}
                      onClick={() => update(q.uid, { correctIndex: oi })}
                    >
                      {q.custom ? (
                        <input
                          className="option-input"
                          type="text"
                          placeholder={`Option ${oi + 1}`}
                          value={opt}
                          maxLength={60}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => editOption(q.uid, oi, e.target.value)}
                        />
                      ) : (
                        <span>{opt}</span>
                      )}
                      {q.correctIndex === oi && <span className="check">✓</span>}
                    </button>
                    {q.custom && q.options.length > 2 && (
                      <button
                        className="icon-btn small"
                        title="Remove option"
                        onClick={() => removeOption(q.uid, oi)}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {q.custom && (
                <button className="btn btn-ghost btn-sm" onClick={() => addOption(q.uid)}>
                  + Add option
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="block">
        <h2 className="block-title">
          Add questions <span className="badge">{PRESET_COUNT}+</span>
        </h2>
        {drafts.length >= MAX_QUESTIONS ? (
          <p className="empty">You&apos;ve reached the max of {MAX_QUESTIONS} questions. 🎯</p>
        ) : (
          <>
            {/* Category tabs */}
            <div className="cat-tabs">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  className={`cat-tab ${activeCategory === c.id && !search ? "cat-tab-active" : ""}`}
                  onClick={() => {
                    setActiveCategory(c.id);
                    setSearch("");
                  }}
                >
                  {c.emoji} {c.label}
                </button>
              ))}
            </div>

            <input
              className="input"
              type="text"
              placeholder="🔍 Search all questions…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            {!search && activeMeta?.mature && (
              <p className="mature-note">🔞 Heads up: these are flirty, for-adults questions.</p>
            )}

            <div className="preset-grid">
              {visiblePresets.length === 0 ? (
                <p className="empty">No questions match “{search}”.</p>
              ) : (
                visiblePresets.map((p) => (
                  <button
                    key={p.id}
                    className="preset-chip"
                    disabled={usedPresetIds.has(p.id)}
                    onClick={() => addPreset(p.id)}
                  >
                    {usedPresetIds.has(p.id) ? "✓ " : "+ "}
                    {p.text}
                  </button>
                ))
              )}
            </div>

            <button className="btn btn-ghost" onClick={addCustom}>
              ✏️ Write a custom question
            </button>
          </>
        )}
      </section>

      {error && <p className="error">⚠️ {error}</p>}

      <div className="sticky-actions">
        <button
          className="btn btn-primary btn-lg btn-block"
          onClick={handleSubmit}
          disabled={submitting}
        >
          {submitting ? "Creating…" : "✅ Create quiz & get my link"}
        </button>
      </div>
    </main>
  );
}
