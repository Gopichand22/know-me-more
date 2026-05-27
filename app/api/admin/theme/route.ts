import { NextResponse } from "next/server";
import { getThemeSetting, setThemeSetting } from "@/lib/settings";
import { THEMES, themeForDate } from "@/lib/themes";

export const runtime = "nodejs";

// Set ADMIN_KEY in your environment for production. This default is for local dev only.
const ADMIN_KEY = process.env.ADMIN_KEY || "admin123";

function authorized(key: string | null): boolean {
  return !!key && key === ADMIN_KEY;
}

/** GET current theme + the list of available themes (admin only). */
export async function GET(request: Request) {
  const key = new URL(request.url).searchParams.get("key");
  if (!authorized(key)) {
    return NextResponse.json({ error: "Invalid admin key." }, { status: 401 });
  }
  return NextResponse.json({
    current: await getThemeSetting(),
    suggestedToday: themeForDate(new Date()).id,
    themes: THEMES,
  });
}

interface ThemeBody {
  key?: unknown;
  theme?: unknown;
}

/** POST a new active theme id (or "auto"). Admin only. */
export async function POST(request: Request) {
  let body: ThemeBody;
  try {
    body = (await request.json()) as ThemeBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const key = typeof body.key === "string" ? body.key : null;
  if (!authorized(key)) {
    return NextResponse.json({ error: "Invalid admin key." }, { status: 401 });
  }

  const theme = typeof body.theme === "string" ? body.theme : "";
  const valid = theme === "auto" || THEMES.some((t) => t.id === theme);
  if (!valid) {
    return NextResponse.json({ error: "Unknown theme." }, { status: 400 });
  }

  await setThemeSetting(theme);
  return NextResponse.json({ current: theme });
}
