import { db, dbReady } from "./db";
import { resolveTheme, type Theme } from "./themes";

const THEME_KEY = "active_theme";

export async function getSetting(key: string): Promise<string | null> {
  await dbReady;
  const rs = await db.execute({ sql: `SELECT value FROM settings WHERE key = ?`, args: [key] });
  return rs.rows[0] ? String(rs.rows[0].value) : null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await dbReady;
  await db.execute({
    sql: `INSERT INTO settings (key, value) VALUES (?, ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    args: [key, value],
  });
}

/** The raw stored theme choice: a theme id, "auto", or "default" (never set). */
export async function getThemeSetting(): Promise<string> {
  return (await getSetting(THEME_KEY)) ?? "default";
}

export async function setThemeSetting(value: string): Promise<void> {
  await setSetting(THEME_KEY, value);
}

/** The concrete theme to render right now (resolves "auto" against today's date). */
export async function getActiveTheme(): Promise<Theme> {
  return resolveTheme(await getThemeSetting());
}
