import type { JlptLevel, VerbFormKey } from "@/data/conjugation";

export interface ConjugationHistoryQuestionItem {
  id: string;
  form: VerbFormKey;
  level: JlptLevel;
  pattern: string;
  beforeJp: string;
  afterJp: string;
  answerJp: string;
  answerHira: string;
  fullHira: string;
  translationVi: string;
  explanation: string;
  selectedJp: string | null;
  isCorrect: boolean;
}

export interface ConjugationQuizHistoryEntry {
  id: string;
  completedAt: string;
  levels: JlptLevel[];
  forms: VerbFormKey[];
  groupFilter: "ALL" | "I" | "II" | "III";
  isRetryWrongMode: boolean;
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  scorePct: number;
  maxStreak: number;
  durationSeconds: number;
  formBreakdown: Array<{ form: VerbFormKey; total: number; correct: number }>;
  items: ConjugationHistoryQuestionItem[];
}

const MAX_HISTORY_ENTRIES = 50;

function getHistoryStorageKey(userScope: string): string {
  return `dekiru-3d-conj-history-v1:${userScope}`;
}

export function loadConjugationHistory(userScope: string): ConjugationQuizHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(getHistoryStorageKey(userScope));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ConjugationQuizHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveConjugationHistoryEntry(
  userScope: string,
  entry: ConjugationQuizHistoryEntry
): ConjugationQuizHistoryEntry[] {
  const prev = loadConjugationHistory(userScope);
  const next = [entry, ...prev].slice(0, MAX_HISTORY_ENTRIES);
  try {
    localStorage.setItem(getHistoryStorageKey(userScope), JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function deleteConjugationHistoryEntry(
  userScope: string,
  entryId: string
): ConjugationQuizHistoryEntry[] {
  const prev = loadConjugationHistory(userScope);
  const next = prev.filter((item) => item.id !== entryId);
  try {
    localStorage.setItem(getHistoryStorageKey(userScope), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function clearConjugationHistory(userScope: string): void {
  try {
    localStorage.removeItem(getHistoryStorageKey(userScope));
  } catch {
    // ignore storage errors
  }
}

export function formatHistoryTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${hh}:${mm} • ${dd}/${mo}/${yyyy}`;
}

export function formatDurationVi(seconds: number): string {
  const s = Math.max(1, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  if (mins === 0) return `${rem} giây`;
  return `${mins}p ${rem}s`;
}
