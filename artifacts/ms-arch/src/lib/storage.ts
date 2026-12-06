import type { Blueprint, Draft, StoredSection } from "./types";

const HISTORY_KEY = "ms-arch:blueprints:v1";
const DRAFT_KEY = "ms-arch:draft:v1";
const THEME_KEY = "ms-arch:theme";
export const MAX_BLUEPRINTS = 50;

export type Theme = "light" | "dark";

function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function isStoredSection(value: unknown): value is StoredSection {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as StoredSection).text === "string"
  );
}

function isBlueprint(value: unknown): value is Blueprint {
  if (typeof value !== "object" || value === null) return false;
  const bp = value as Partial<Blueprint>;
  if (
    typeof bp.id !== "string" ||
    typeof bp.concept !== "string" ||
    typeof bp.stack !== "string" ||
    typeof bp.createdAt !== "string" ||
    typeof bp.sections !== "object" ||
    bp.sections === null
  ) {
    return false;
  }
  return Object.values(bp.sections).every(isStoredSection);
}

export function loadBlueprints(): Blueprint[] {
  const raw = readJson<unknown>(HISTORY_KEY);
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isBlueprint)
    .sort((a, b) => Date.parse(b.updatedAt || b.createdAt) - Date.parse(a.updatedAt || a.createdAt))
    .slice(0, MAX_BLUEPRINTS);
}

export function saveBlueprint(blueprint: Blueprint): Blueprint[] {
  const existing = loadBlueprints().filter((bp) => bp.id !== blueprint.id);
  const next = [blueprint, ...existing].slice(0, MAX_BLUEPRINTS);
  writeJson(HISTORY_KEY, next);
  return next;
}

export function deleteBlueprint(id: string): Blueprint[] {
  const next = loadBlueprints().filter((bp) => bp.id !== id);
  writeJson(HISTORY_KEY, next);
  return next;
}

export function clearBlueprints(): Blueprint[] {
  writeJson(HISTORY_KEY, []);
  return [];
}

export function loadDraft(): Draft | null {
  const raw = readJson<Partial<Draft>>(DRAFT_KEY);
  if (!raw || typeof raw.concept !== "string" || typeof raw.stack !== "string") {
    return null;
  }
  return {
    concept: raw.concept,
    stack: raw.stack,
    title: typeof raw.title === "string" ? raw.title : "",
    deepThink: raw.deepThink === true,
  };
}

export function saveDraft(draft: Draft): void {
  writeJson(DRAFT_KEY, draft);
}

export function loadTheme(): Theme {
  try {
    return window.localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function saveTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage can be unavailable in private mode; theming still works for the session.
  }
}
