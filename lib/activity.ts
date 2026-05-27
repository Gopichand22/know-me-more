// Client-side history kept in the browser's localStorage so a person can always
// find every quiz they created AND every quiz they answered — even after making
// their own quiz. (No login: identity is the device/browser.)

export interface AnsweredEntry {
  id: string;
  creatorName: string;
  score: number;
  total: number;
  at: number;
}

export interface CreatedEntry {
  id: string;
  creatorName: string;
  ownerKey: string;
  at: number;
}

const DEVICE_KEY = "kmq_device";
const ANSWERED_KEY = "kmq_answered";
const CREATED_KEY = "kmq_created";

/** A stable per-browser id so a device can only play each quiz once. */
export function getDeviceId(): string {
  try {
    let deviceId = localStorage.getItem(DEVICE_KEY);
    if (!deviceId) {
      deviceId =
        (typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : Math.random().toString(36).slice(2)) + Date.now().toString(36);
      localStorage.setItem(DEVICE_KEY, deviceId);
    }
    return deviceId;
  } catch {
    return "";
  }
}

function read<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

function write<T>(key: string, items: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    /* storage unavailable */
  }
}

export function getAnswered(): AnsweredEntry[] {
  return read<AnsweredEntry>(ANSWERED_KEY).sort((a, b) => b.at - a.at);
}

/** Record (or update) a quiz the user answered, keeping their latest score. */
export function addAnswered(entry: AnsweredEntry): void {
  const items = read<AnsweredEntry>(ANSWERED_KEY).filter((e) => e.id !== entry.id);
  items.push(entry);
  write(ANSWERED_KEY, items);
}

export function getCreated(): CreatedEntry[] {
  return read<CreatedEntry>(CREATED_KEY).sort((a, b) => b.at - a.at);
}

export function addCreated(entry: CreatedEntry): void {
  const items = read<CreatedEntry>(CREATED_KEY).filter((e) => e.id !== entry.id);
  items.push(entry);
  write(CREATED_KEY, items);
}

export function getOwnerKey(quizId: string): string | null {
  return getCreated().find((e) => e.id === quizId)?.ownerKey ?? null;
}
