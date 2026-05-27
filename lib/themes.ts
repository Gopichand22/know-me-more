// Festival / special-day themes. Each theme overrides a handful of CSS variables.
// Admins pick the active theme (or "auto" to follow the calendar) in /admin.

export interface Theme {
  id: string;
  name: string;
  region: string;
  emoji: string;
  /** Approximate date(s) the day falls on, shown to the admin. */
  when: string;
  // CSS variable values:
  bg1: string;
  bg2: string;
  accent: string;
  accent2: string;
  highlight: string;
}

export const THEMES: Theme[] = [
  {
    id: "default",
    name: "Classic",
    region: "Default",
    emoji: "🎉",
    when: "Everyday",
    bg1: "#6d28d9",
    bg2: "#db2777",
    accent: "#7c3aed",
    accent2: "#ec4899",
    highlight: "#ffe066",
  },
  {
    id: "newyear",
    name: "New Year",
    region: "Global",
    emoji: "🎆",
    when: "Jan 1",
    bg1: "#0f1535",
    bg2: "#3a1c71",
    accent: "#e94560",
    accent2: "#f5b301",
    highlight: "#ffd700",
  },
  {
    id: "valentines",
    name: "Valentine's Day",
    region: "Global",
    emoji: "💖",
    when: "Feb 14",
    bg1: "#ad1457",
    bg2: "#f06292",
    accent: "#d81b60",
    accent2: "#ec407a",
    highlight: "#fff176",
  },
  {
    id: "holi",
    name: "Holi",
    region: "India",
    emoji: "🎨",
    when: "Mar (varies)",
    bg1: "#e91e63",
    bg2: "#00bcd4",
    accent: "#8e24aa",
    accent2: "#ff5722",
    highlight: "#ffeb3b",
  },
  {
    id: "europe-day",
    name: "Europe Day",
    region: "Europe",
    emoji: "🇪🇺",
    when: "May 9",
    bg1: "#003399",
    bg2: "#1565c0",
    accent: "#1565c0",
    accent2: "#ffcc00",
    highlight: "#ffcc00",
  },
  {
    id: "russia-day",
    name: "Russia Day",
    region: "Russia",
    emoji: "🇷🇺",
    when: "Jun 12",
    bg1: "#0039a6",
    bg2: "#d52b1e",
    accent: "#d52b1e",
    accent2: "#0039a6",
    highlight: "#ffd54f",
  },
  {
    id: "july4",
    name: "Independence Day",
    region: "USA",
    emoji: "🎇",
    when: "Jul 4",
    bg1: "#0a3161",
    bg2: "#b31942",
    accent: "#b31942",
    accent2: "#0a3161",
    highlight: "#ffd966",
  },
  {
    id: "halloween",
    name: "Halloween",
    region: "Global",
    emoji: "🎃",
    when: "Oct 31",
    bg1: "#1a0033",
    bg2: "#ff6d00",
    accent: "#6a1b9a",
    accent2: "#ff6d00",
    highlight: "#ff9800",
  },
  {
    id: "diwali",
    name: "Diwali",
    region: "India",
    emoji: "🪔",
    when: "Oct–Nov (varies)",
    bg1: "#4a148c",
    bg2: "#ff6f00",
    accent: "#d84315",
    accent2: "#ffab00",
    highlight: "#ffd54f",
  },
  {
    id: "christmas",
    name: "Christmas",
    region: "Global",
    emoji: "🎄",
    when: "Dec 24–26",
    bg1: "#b71c1c",
    bg2: "#1b5e20",
    accent: "#2e7d32",
    accent2: "#c62828",
    highlight: "#ffd700",
  },
];

const DEFAULT_THEME = THEMES[0];

export function getTheme(id: string): Theme {
  return THEMES.find((t) => t.id === id) ?? DEFAULT_THEME;
}

/** Fixed-date holidays mapped to "MM-DD" → theme id (lunar festivals are approximate). */
const DATE_THEMES: Record<string, string> = {
  "01-01": "newyear",
  "02-14": "valentines",
  "03-03": "holi",
  "03-04": "holi",
  "05-09": "europe-day",
  "06-12": "russia-day",
  "07-04": "july4",
  "10-31": "halloween",
  "11-08": "diwali",
  "12-24": "christmas",
  "12-25": "christmas",
  "12-26": "christmas",
};

/** The theme suggested for a given date (defaults to Classic). */
export function themeForDate(date: Date): Theme {
  const mmdd = `${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
  return getTheme(DATE_THEMES[mmdd] ?? "default");
}

/**
 * Resolve a stored setting into a concrete theme.
 * The stored value is a theme id, or "auto" to follow the calendar.
 */
export function resolveTheme(stored: string | null, now: Date = new Date()): Theme {
  if (!stored || stored === "auto") return themeForDate(now);
  return getTheme(stored);
}

/** Inline CSS-variable style object for applying a theme to an element. */
export function themeVars(theme: Theme): Record<string, string> {
  return {
    "--bg-1": theme.bg1,
    "--bg-2": theme.bg2,
    "--accent": theme.accent,
    "--accent-2": theme.accent2,
    "--highlight": theme.highlight,
  };
}
