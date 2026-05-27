// Aggregates the per-category question files into one preset bank.
// Each preset gets a stable id (`<category>-<index>`) and its category attached.
import type { BankQuestion } from "./question-bank/types";
import knowMe from "./question-bank/know-me";
import fun from "./question-bank/fun";
import friends from "./question-bank/friends";
import lovers from "./question-bank/lovers";
import adult from "./question-bank/adult";
import games from "./question-bank/games";
import thisOrThat from "./question-bank/this-or-that";

export interface Category {
  id: string;
  label: string;
  emoji: string;
  /** Shown with a gentle warning in the UI. */
  mature?: boolean;
}

export interface PresetQuestion {
  id: string;
  category: string;
  text: string;
  options: string[];
}

export const CATEGORIES: Category[] = [
  { id: "know-me", label: "Know About Me", emoji: "💁" },
  { id: "fun", label: "Fun", emoji: "🎉" },
  { id: "friends", label: "Friends", emoji: "👯" },
  { id: "lovers", label: "Lovers", emoji: "💕" },
  { id: "adult", label: "18+", emoji: "🔞", mature: true },
  { id: "games", label: "Games", emoji: "🎮" },
  { id: "this-or-that", label: "This or That", emoji: "⚖️" },
];

const SOURCES: Record<string, BankQuestion[]> = {
  "know-me": knowMe,
  fun,
  friends,
  lovers,
  adult,
  games,
  "this-or-that": thisOrThat,
};

function build(): PresetQuestion[] {
  const all: PresetQuestion[] = [];
  for (const category of CATEGORIES) {
    const list = SOURCES[category.id] ?? [];
    list.forEach((q, i) => {
      all.push({
        id: `${category.id}-${i}`,
        category: category.id,
        text: q.text,
        options: q.options,
      });
    });
  }
  return all;
}

export const PRESET_QUESTIONS: PresetQuestion[] = build();

/** Total count, handy for display (e.g. "500+ questions"). */
export const PRESET_COUNT = PRESET_QUESTIONS.length;

export function presetsByCategory(categoryId: string): PresetQuestion[] {
  return PRESET_QUESTIONS.filter((q) => q.category === categoryId);
}
