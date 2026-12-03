"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  BookSlug,
  LessonProgressRecord,
  MistakeRecord,
  SrsRating,
  SrsRecord,
} from "@/types/dekiru";
import { calculateNextSrs } from "@/lib/srs";

export type TimeOfDay = "morning" | "noon" | "sunset" | "night";
export type TimeMode = "auto" | TimeOfDay;

function getSystemTimeOfDay(): TimeOfDay {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 11) return "morning";
  if (hour >= 11 && hour < 17) return "noon";
  if (hour >= 17 && hour < 19) return "sunset";
  return "night";
}

function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getYesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function computeNextStreak(prevStreak: number, lastStudyDate: string | null): { streak: number; lastStudyDate: string } {
  const today = getTodayKey();
  if (lastStudyDate === today) {
    return { streak: Math.max(prevStreak, 1), lastStudyDate: today };
  }
  if (lastStudyDate === getYesterdayKey()) {
    return { streak: prevStreak + 1, lastStudyDate: today };
  }
  return { streak: 1, lastStudyDate: today };
}

interface AppState {
  xp: number;
  streak: number;
  lastStudyDate: string | null;
  showFurigana: boolean;
  enable3D: boolean;
  bgMode: "floral" | "3d";
  timeMode: TimeMode;
  speechRate: number;
  userName: string | null;
  progress: Record<string, LessonProgressRecord>;
  srs: Record<string, SrsRecord>;
  mistakes: MistakeRecord[];
}

interface AppContextValue extends AppState {
  resolvedTimeOfDay: TimeOfDay;
  toggleFurigana: () => void;
  toggle3D: () => void;
  setBgMode: (mode: "floral" | "3d") => void;
  setTimeMode: (mode: TimeMode) => void;
  setSpeechRate: (rate: number) => void;
  addXp: (amount: number, meta?: { bookSlug?: BookSlug; lessonNumber?: number; section?: string; testScore?: number }) => void;
  markSectionDone: (bookSlug: BookSlug, lessonNumber: number, section: "vocab" | "kanji" | "grammar" | "practice", xpReward?: number) => void;
  recordTestScore: (bookSlug: BookSlug, lessonNumber: number, score: number) => void;
  rateSrsCard: (itemKey: string, rating: SrsRating) => void;
  addMistake: (mistake: Omit<MistakeRecord, "id" | "createdAt">) => void;
  resolveMistake: (id: string) => void;
  getLessonProgress: (bookSlug: BookSlug, lessonNumber: number) => LessonProgressRecord;
}

const STORAGE_KEY = "dekiru-3d-state-v2";

const DEFAULT_PROGRESS: LessonProgressRecord = {
  vocabDone: false,
  kanjiDone: false,
  grammarDone: false,
  practiceDone: false,
  stars: 0,
};

const INITIAL_STATE: AppState = {
  xp: 0,
  streak: 0,
  lastStudyDate: null,
  showFurigana: true,
  enable3D: true,
  bgMode: "floral",
  timeMode: "auto",
  speechRate: 0.95,
  userName: null,
  progress: {},
  srs: {},
  mistakes: [],
};

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [systemTime, setSystemTime] = useState<TimeOfDay>("morning");

  useEffect(() => {
    setSystemTime(getSystemTimeOfDay());
    const timer = setInterval(() => {
      setSystemTime(getSystemTimeOfDay());
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppState>;
        const today = getTodayKey();
        const yesterday = getYesterdayKey();
        const isStreakAlive =
          parsed.lastStudyDate === today || parsed.lastStudyDate === yesterday;
        setState((prev) => ({
          ...prev,
          ...parsed,
          streak: isStreakAlive ? parsed.streak ?? 0 : 0,
        }));
      }
    } catch {
      // ignore storage errors
    }
    setHydrated(true);

    // Sync with Cloud DB if signed in
    fetch("/api/progress")
      .then((res) => res.json())
      .then((data) => {
        if (data?.synced && data.user) {
          setState((prev) => {
            const mergedProgress = { ...prev.progress };
            for (const p of data.progress ?? []) {
              const key = `${p.bookSlug}-${p.lessonNumber}`;
              mergedProgress[key] = {
                vocabDone: p.vocabDone,
                kanjiDone: p.kanjiDone,
                grammarDone: p.grammarDone,
                practiceDone: p.practiceDone,
                testScore: p.testScore ?? undefined,
                stars: p.stars ?? 0,
              };
            }
            return {
              ...prev,
              xp: Math.max(prev.xp, data.user.xp ?? 0),
              streak: Math.max(prev.streak, data.user.streak ?? 1),
              userName: data.user.name || data.user.email || null,
              progress: mergedProgress,
            };
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state, hydrated]);

  const syncToCloud = useCallback(
    (payload: { bookSlug?: BookSlug; lessonNumber?: number; xpDelta?: number; section?: string; testScore?: number }) => {
      fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).catch(() => {});
    },
    []
  );

  const toggleFurigana = useCallback(() => {
    setState((prev) => ({ ...prev, showFurigana: !prev.showFurigana }));
  }, []);

  const toggle3D = useCallback(() => {
    setState((prev) => ({
      ...prev,
      enable3D: !prev.enable3D,
      bgMode: prev.bgMode === "3d" ? "floral" : "3d",
    }));
  }, []);

  const setBgMode = useCallback((mode: "floral" | "3d") => {
    setState((prev) => ({
      ...prev,
      bgMode: mode,
      enable3D: mode === "3d",
    }));
  }, []);

  const setTimeMode = useCallback((mode: TimeMode) => {
    setState((prev) => ({ ...prev, timeMode: mode }));
  }, []);

  const setSpeechRate = useCallback((rate: number) => {
    setState((prev) => ({ ...prev, speechRate: rate }));
  }, []);

  const addXp = useCallback(
    (amount: number, meta?: { bookSlug?: BookSlug; lessonNumber?: number; section?: string; testScore?: number }) => {
      setState((prev) => {
        const s = computeNextStreak(prev.streak, prev.lastStudyDate);
        return {
          ...prev,
          xp: prev.xp + amount,
          streak: s.streak,
          lastStudyDate: s.lastStudyDate,
        };
      });
      syncToCloud({ xpDelta: amount, ...meta });
    },
    [syncToCloud]
  );

  const markSectionDone = useCallback(
    (bookSlug: BookSlug, lessonNumber: number, section: "vocab" | "kanji" | "grammar" | "practice", xpReward = 25) => {
      const key = `${bookSlug}-${lessonNumber}`;
      setState((prev) => {
        const cur = prev.progress[key] ?? { ...DEFAULT_PROGRESS };
        const alreadyDone =
          (section === "vocab" && cur.vocabDone) ||
          (section === "kanji" && cur.kanjiDone) ||
          (section === "grammar" && cur.grammarDone) ||
          (section === "practice" && cur.practiceDone);

        const nextRec: LessonProgressRecord = {
          ...cur,
          vocabDone: cur.vocabDone || section === "vocab",
          kanjiDone: cur.kanjiDone || section === "kanji",
          grammarDone: cur.grammarDone || section === "grammar",
          practiceDone: cur.practiceDone || section === "practice",
        };
        const doneCount = [
          nextRec.vocabDone,
          nextRec.kanjiDone,
          nextRec.grammarDone,
          nextRec.practiceDone,
        ].filter(Boolean).length;
        nextRec.stars = Math.max(nextRec.stars, doneCount >= 4 ? 3 : doneCount >= 2 ? 2 : 1);
        const s = computeNextStreak(prev.streak, prev.lastStudyDate);

        return {
          ...prev,
          xp: alreadyDone ? prev.xp : prev.xp + xpReward,
          streak: s.streak,
          lastStudyDate: s.lastStudyDate,
          progress: { ...prev.progress, [key]: nextRec },
        };
      });
      syncToCloud({ bookSlug, lessonNumber, section, xpDelta: xpReward });
    },
    [syncToCloud]
  );

  const recordTestScore = useCallback(
    (bookSlug: BookSlug, lessonNumber: number, score: number) => {
      const key = `${bookSlug}-${lessonNumber}`;
      const xpEarned = Math.max(20, Math.round(score * 0.6));
      setState((prev) => {
        const cur = prev.progress[key] ?? { ...DEFAULT_PROGRESS };
        const stars = score >= 90 ? 3 : score >= 70 ? 2 : 1;
        const s = computeNextStreak(prev.streak, prev.lastStudyDate);
        return {
          ...prev,
          xp: prev.xp + xpEarned,
          streak: s.streak,
          lastStudyDate: s.lastStudyDate,
          progress: {
            ...prev.progress,
            [key]: {
              ...cur,
              testScore: Math.max(cur.testScore ?? 0, score),
              stars: Math.max(cur.stars, stars),
            },
          },
        };
      });
      syncToCloud({ bookSlug, lessonNumber, testScore: score, xpDelta: xpEarned });
    },
    [syncToCloud]
  );

  const rateSrsCard = useCallback((itemKey: string, rating: SrsRating) => {
    setState((prev) => {
      const s = computeNextStreak(prev.streak, prev.lastStudyDate);
      return {
        ...prev,
        xp: prev.xp + 5,
        streak: s.streak,
        lastStudyDate: s.lastStudyDate,
        srs: {
          ...prev.srs,
          [itemKey]: calculateNextSrs(prev.srs[itemKey], itemKey, rating),
        },
      };
    });
  }, []);

  const addMistake = useCallback((mistake: Omit<MistakeRecord, "id" | "createdAt">) => {
    setState((prev) => {
      const exists = prev.mistakes.some((m) => m.prompt === mistake.prompt);
      if (exists) return prev;
      return {
        ...prev,
        mistakes: [
          {
            ...mistake,
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            createdAt: new Date().toISOString(),
          },
          ...prev.mistakes.slice(0, 49),
        ],
      };
    });
  }, []);

  const resolveMistake = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      xp: prev.xp + 10,
      mistakes: prev.mistakes.filter((m) => m.id !== id),
    }));
  }, []);

  const getLessonProgress = useCallback(
    (bookSlug: BookSlug, lessonNumber: number) => {
      return state.progress[`${bookSlug}-${lessonNumber}`] ?? DEFAULT_PROGRESS;
    },
    [state.progress]
  );

  const resolvedTimeOfDay: TimeOfDay =
    state.timeMode === "auto" ? systemTime : state.timeMode;

  return (
    <AppContext.Provider
      value={{
        ...state,
        resolvedTimeOfDay,
        toggleFurigana,
        toggle3D,
        setBgMode,
        setTimeMode,
        setSpeechRate,
        addXp,
        markSectionDone,
        recordTestScore,
        rateSrsCard,
        addMistake,
        resolveMistake,
        getLessonProgress,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
