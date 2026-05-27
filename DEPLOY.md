# Deploying to Vercel (with Turso database)

This app runs on **Vercel** (serverless) using a **Turso** database (libSQL — a
hosted, SQLite-compatible DB). Locally it needs no database setup; it falls back
to a file at `./data/quiz.db`.

## 1. Push the code to GitHub

```bash
git init
git add .
git commit -m "Know Me Quiz app"
# create a repo on github.com, then:
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

## 2. Create a Turso database (free)

1. Sign up at https://turso.tech and install the CLI (or use the web dashboard).
   ```bash
   # macOS/Linux
   curl -sSfL https://get.tur.so/install.sh | bash
   turso auth signup
   ```
2. Create a database and grab its credentials:
   ```bash
   turso db create know-me-quiz
   turso db show know-me-quiz --url        # -> libsql://know-me-quiz-<you>.turso.io
   turso db tokens create know-me-quiz     # -> a long auth token
   ```
   (You can do all of this from the Turso web dashboard instead — "Create Database",
   then copy the **URL** and create a **token**.)

> The database tables are created automatically by the app on first request, so
> you don't need to run any SQL yourself.

## 3. Deploy on Vercel

1. Go to https://vercel.com, "Add New… → Project", and import your GitHub repo.
2. Framework preset will auto-detect **Next.js** — leave the defaults.
3. Add **Environment Variables** (Project → Settings → Environment Variables):

   | Name | Value |
   |------|-------|
   | `TURSO_DATABASE_URL` | `libsql://know-me-quiz-<you>.turso.io` |
   | `TURSO_AUTH_TOKEN` | the token from step 2 |
   | `ADMIN_KEY` | a strong secret of your choice (for `/admin`) |

4. Click **Deploy**. You'll get a URL like `https://your-app.vercel.app`.

That's it. The site is live over HTTPS, so the **native share popup** and **public
share links** work correctly.

## Local development

No setup needed — just:

```bash
npm install
npm run dev      # uses ./data/quiz.db automatically
```

To test against your real Turso DB locally, copy `.env.example` to `.env.local`
and fill in `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN`.

## Notes

- **Admin key:** set a strong `ADMIN_KEY` in Vercel — the local fallback is `admin123`.
- **Data persistence:** all quizzes, attempts, leaderboards, retry requests, and the
  active theme live in Turso, so they persist across deploys and serverless instances.
- **Custom domain:** add one in Vercel → Settings → Domains if you want a branded URL.
