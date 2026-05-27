# 🤔 How Well Do You Know Me?

A fun quiz app. You build a short quiz about yourself, share the link with friends,
and they try to guess your answers. Everyone who plays shows up on a live leaderboard,
ranked by who knows you best.

## How it works

1. **Create** — pick from preset "fun fact" questions and/or write your own custom
   questions (up to **10** per quiz), choosing *your* real answer for each.
2. **Share** — you get a unique link (e.g. `/quiz/abc123`) to send to friends.
3. **Play** — friends open the link, guess your answers, and get a score.
   Each device can play a given quiz **once**.
4. **Leaderboard** — every attempt is ranked at `/quiz/abc123/leaderboard`.

> 🔒 Correct answers are **never sent to the browser** when friends play — scoring
> happens on the server, so the quiz can't be "inspected" to cheat.

> 📱 "One response per device" is enforced two ways: a stable id in the browser's
> `localStorage` blocks replays on load, and a unique `(quiz, device)` index in the
> database rejects duplicates server-side. Note this is per-browser — clearing site
> data or using a different browser counts as a new device.

## Tech stack

- **Next.js 15** (App Router) — pages + API route handlers in one codebase
- **libSQL / Turso** via `@libsql/client` — SQLite-compatible. Local dev uses a
  file (`data/quiz.db`); production uses a hosted Turso database.
- **Plain CSS** — no UI framework, a single themed `app/globals.css`

## Getting started

```bash
npm install
npm run dev      # start the dev server at http://localhost:3000
```

No database setup needed locally — the app creates `data/quiz.db` automatically
on first run (the `data/` folder is git-ignored).

## Deploying

This app is built to deploy on **Vercel + Turso**. See **[DEPLOY.md](DEPLOY.md)**
for step-by-step instructions. In short: create a free Turso database, then set
`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, and `ADMIN_KEY` in Vercel's env vars.

## Extra features

- **My quizzes** (`/my`) — every quiz you created *and* every quiz you answered, with
  a link to each leaderboard. History is kept per-browser in `localStorage`, so making
  your own quiz never makes the ones you answered disappear.
- **One more try** — after playing, a friend can ask the creator for a single extra
  attempt. The creator approves or declines from their private **manage** link
  (`/quiz/[id]/manage?k=…`); approving lets that device replay once (overwriting their
  score), declining is final.
- **Festival themes** — an admin panel (`/admin`, protected by `ADMIN_KEY`) recolors the
  whole app for holidays in India / US / Europe / Russia (Diwali, Holi, July 4th,
  Christmas, etc.), or follow the calendar automatically with **Auto**.

## Configuration

Copy `.env.example` to `.env.local` and set `ADMIN_KEY` (defaults to `admin123` if unset).

## Project structure

```
app/
  page.tsx                          Home / landing
  create/page.tsx                   Build a quiz (client)
  my/page.tsx                       "My quizzes" — created + answered history
  admin/page.tsx                    Theme admin panel (ADMIN_KEY protected)
  quiz/[id]/page.tsx                Friend plays + "one more try" request
  quiz/[id]/share/page.tsx          Share link + private manage link
  quiz/[id]/leaderboard/page.tsx    Live leaderboard
  quiz/[id]/manage/page.tsx         Creator approves/declines retry requests
  api/quizzes/route.ts              POST  create a quiz (returns owner key)
  api/quizzes/[id]/route.ts         GET   quiz questions (no answers)
  api/quizzes/[id]/attempts/route.ts  POST submit attempt · GET leaderboard
  api/quizzes/[id]/retry/route.ts     POST request retry · GET retry status
  api/quizzes/[id]/requests/route.ts  GET list requests · POST approve/deny (owner)
  api/admin/theme/route.ts          GET themes · POST set active theme (admin)
lib/
  db.ts                 libSQL client + schema (Turso in prod, file locally)
  quizzes.ts            Data access + server-side scoring + retry logic
  settings.ts           Key/value settings (active theme)
  themes.ts             Festival theme definitions + date mapping
  activity.ts           Per-browser device id + created/answered history
  config.ts             YouTube channel / branding config
  questions.ts          Aggregates the question bank
  question-bank/        ~500 questions, one file per category
  types.ts              Shared TypeScript types
```

## Notes & next steps

- The data layer is **async** (libSQL). Local dev uses `data/quiz.db`; production
  uses Turso via `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN`. See [DEPLOY.md](DEPLOY.md).
- Lunar festival dates (Diwali, Holi) shift each year — the **Auto** mapping uses an
  approximation, so set those manually in `/admin` for exact dates.
- Ideas to extend: timed questions, share-result images, or email/push when a retry
  request comes in.
