"use client";

import React, { createContext, useContext, useEffect, useMemo, useState, useCallback, useRef } from "react";
import { useSession } from "next-auth/react";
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

function computeNextStreak(
  prevStreak: number,
  lastStudyDate: string | null
): { streak: number; lastStudyDate: string } {
  const today = getTodayKey();
  if (lastStudyDate === today) {
    return { streak: Math.max(prevStreak, 1), lastStudyDate: today };
  }
  if (lastStudyDate === getYesterdayKey()) {
    return { streak: prevStreak + 1, lastStudyDate: today };
  }
  return { streak: 1, lastStudyDate: today };
}

interface UiPreferences {
  showFurigana: boolean;
  enable3D: boolean;
  bgMode: "floral" | "3d";
  timeMode: TimeMode;
  speechRate: number;
}

interface UserStudyData {
  xp: number;
  streak: number;
  lastStudyDate: string | null;
  progress: Record<string, LessonProgressRecord>;
  srs: Record<string, SrsRecord>;
  mistakes: MistakeRecord[];
}

interface AppState extends UiPreferences, UserStudyData {
  userName: string | null;
}

interface AppContextValue extends AppState {
  resolvedTimeOfDay: TimeOfDay;
  toggleFurigana: () => void;
  toggle3D: () => void;
  setBgMode: (mode: "floral" | "3d") => void;
  setTimeMode: (mode: TimeMode) => void;
  setSpeechRate: (rate: number) => void;
  addXp: (
    amount: number,
    meta?: { bookSlug?: BookSlug; lessonNumber?: number; section?: string; testScore?: number }
  ) => void;
  markSectionDone: (
    bookSlug: BookSlug,
    lessonNumber: number,
    section: "vocab" | "kanji" | "grammar" | "practice",
    xpReward?: number
  ) => void;
  recordTestScore: (bookSlug: BookSlug, lessonNumber: number, score: number) => void;
  rateSrsCard: (itemKey: string, rating: SrsRating) => void;
  addMistake: (mistake: Omit<MistakeRecord, "id" | "createdAt">) => void;
  resolveMistake: (id: string) => void;
  getLessonProgress: (bookSlug: BookSlug, lessonNumber: number) => LessonProgressRecord;
}

const PREFS_STORAGE_KEY = "dekiru-3d-prefs-v1";
const LEGACY_STORAGE_KEY = "dekiru-3d-state-v2";

function getStudyStorageKey(userScope: string): string {
  return `dekiru-3d-study-v3:${userScope}`;
}

const DEFAULT_PROGRESS: LessonProgressRecord = {
  vocabDone: false,
  kanjiDone: false,
  grammarDone: false,
  practiceDone: false,
  stars: 0,
};

const DEFAULT_PREFS: UiPreferences = {
  showFurigana: true,
  enable3D: true,
  bgMode: "floral",
  timeMode: "auto",
  speechRate: 0.95,
};

const EMPTY_STUDY_DATA: UserStudyData = {
  xp: 0,
  streak: 0,
  lastStudyDate: null,
  progress: {},
  srs: {},
  mistakes: [],
};

function readPrefsFromStorage(): UiPreferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UiPreferences>;
      return {
        showFurigana: typeof parsed.showFurigana === "boolean" ? parsed.showFurigana : DEFAULT_PREFS.showFurigana,
        enable3D: typeof parsed.enable3D === "boolean" ? parsed.enable3D : DEFAULT_PREFS.enable3D,
        bgMode: parsed.bgMode === "3d" ? "3d" : "floral",
        timeMode:
          parsed.timeMode === "morning" ||
          parsed.timeMode === "noon" ||
          parsed.timeMode === "sunset" ||
          parsed.timeMode === "night" ||
          parsed.timeMode === "auto"
            ? parsed.timeMode
            : "auto",
        speechRate:
          typeof parsed.speechRate === "number" && parsed.speechRate >= 0.5 && parsed.speechRate <= 1.5
            ? parsed.speechRate
            : DEFAULT_PREFS.speechRate,
      };
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_PREFS;
}

function readStudyDataFromStorage(userScope: string): UserStudyData {
  try {
    const raw = localStorage.getItem(getStudyStorageKey(userScope));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserStudyData>;
      const today = getTodayKey();
      const yesterday = getYesterdayKey();
      const isStreakAlive =
        parsed.lastStudyDate === today || parsed.lastStudyDate === yesterday;
      return {
        xp: typeof parsed.xp === "number" && Number.isFinite(parsed.xp) ? parsed.xp : 0,
        streak: isStreakAlive && typeof parsed.streak === "number" ? parsed.streak : 0,
        lastStudyDate: typeof parsed.lastStudyDate === "string" ? parsed.lastStudyDate : null,
        progress:
          parsed.progress && typeof parsed.progress === "object" ? parsed.progress : {},
        srs: parsed.srs && typeof parsed.srs === "object" ? parsed.srs : {},
        mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return { ...EMPTY_STUDY_DATA };
}

interface SettingsContextValue extends UiPreferences {
  resolvedTimeOfDay: TimeOfDay;
  toggleFurigana: () => void;
  toggle3D: () => void;
  setBgMode: (mode: "floral" | "3d") => void;
  setTimeMode: (mode: TimeMode) => void;
  setSpeechRate: (rate: number) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);
const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const [prefs, setPrefs] = useState<UiPreferences>(DEFAULT_PREFS);
  const [study, setStudy] = useState<UserStudyData & { userName: string | null }>({
    ...EMPTY_STUDY_DATA,
    userName: null,
  });
  const [activeScope, setActiveScope] = useState<string | null>(null);
  const [systemTime, setSystemTime] = useState<TimeOfDay>("morning");
  const prevScopeRef = useRef<string | null>(null);
  const cloudSyncDisabledRef = useRef<boolean>(false);

  useEffect(() => {
    setSystemTime(getSystemTimeOfDay());
    const timer = setInterval(() => {
      setSystemTime(getSystemTimeOfDay());
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  // Clean up legacy unscoped storage key once to avoid cross-user PII/progress leakage
  useEffect(() => {
    try {
      const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (legacy) {
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }, []);

  // Load UI preferences + strictly user-scoped study progress whenever auth identity changes
  useEffect(() => {
    if (status === "loading") return;

    const nextScope =
      status === "authenticated" && session?.user?.id
        ? `user:${session.user.id}`
        : "guest";

    const loadedPrefs = readPrefsFromStorage();
    const scopedStudy = readStudyDataFromStorage(nextScope);
    const displayName =
      status === "authenticated" && session?.user
        ? session.user.name || session.user.username || null
        : null;

    prevScopeRef.current = nextScope;
    setActiveScope(nextScope);
    setPrefs(loadedPrefs);
    setStudy({
      ...scopedStudy,
      userName: displayName,
    });

    if (status !== "authenticated" || !session?.user?.id) {
      cloudSyncDisabledRef.current = false;
      return;
    }

    // Env-based admin account runs locally without Prisma DB record; skip redundant network call
    if (session.user.id === "admin-root") {
      cloudSyncDisabledRef.current = true;
      return;
    }

    cloudSyncDisabledRef.current = false;
    let cancelled = false;
    fetch("/api/progress")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (data?.reason === "local-only" || data?.reason === "env-admin") {
          cloudSyncDisabledRef.current = true;
          return;
        }
        if (data?.synced && data.user) {
          setStudy((prev) => {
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
              userName: displayName || data.user.name || null,
              progress: mergedProgress,
            };
          });
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [session?.user?.id, session?.user?.name, session?.user?.username, status]);

  // Persist UI preferences only when preferences actually change
  useEffect(() => {
    if (!activeScope || prevScopeRef.current !== activeScope) return;
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage quota errors
    }
  }, [prefs, activeScope]);

  // Persist user-scoped study data independently of UI preferences
  useEffect(() => {
    if (!activeScope || prevScopeRef.current !== activeScope) return;
    try {
      const studyData: UserStudyData = {
        xp: study.xp,
        streak: study.streak,
        lastStudyDate: study.lastStudyDate,
        progress: study.progress,
        srs: study.srs,
        mistakes: study.mistakes,
      };
      localStorage.setItem(getStudyStorageKey(activeScope), JSON.stringify(studyData));
    } catch {
      // ignore storage quota errors
    }
  }, [study, activeScope]);

  const syncToCloud = useCallback(
    (payload: {
      bookSlug?: BookSlug;
      lessonNumber?: number;
      xpDelta?: number;
      section?: string;
      testScore?: number;
    }) => {
      if (status !== "authenticated" || cloudSyncDisabledRef.current) return;
      fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).catch(() => {});
    },
    [status]
  );

  const toggleFurigana = useCallback(() => {
    setPrefs((prev) => ({ ...prev, showFurigana: !prev.showFurigana }));
  }, []);

  const toggle3D = useCallback(() => {
    setPrefs((prev) => ({
      ...prev,
      enable3D: !prev.enable3D,
      bgMode: prev.bgMode === "3d" ? "floral" : "3d",
    }));
  }, []);

  const setBgMode = useCallback((mode: "floral" | "3d") => {
    setPrefs((prev) => ({
      ...prev,
      bgMode: mode,
      enable3D: mode === "3d",
    }));
  }, []);

  const setTimeMode = useCallback((mode: TimeMode) => {
    setPrefs((prev) => ({ ...prev, timeMode: mode }));
  }, []);

  const setSpeechRate = useCallback((rate: number) => {
    setPrefs((prev) => ({ ...prev, speechRate: rate }));
  }, []);

  const addXp = useCallback(
    (
      amount: number,
      meta?: { bookSlug?: BookSlug; lessonNumber?: number; section?: string; testScore?: number }
    ) => {
      setStudy((prev) => {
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
    (
      bookSlug: BookSlug,
      lessonNumber: number,
      section: "vocab" | "kanji" | "grammar" | "practice",
      xpReward = 25
    ) => {
      const key = `${bookSlug}-${lessonNumber}`;
      setStudy((prev) => {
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
      setStudy((prev) => {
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
    setStudy((prev) => {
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
    setStudy((prev) => {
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
    setStudy((prev) => ({
      ...prev,
      xp: prev.xp + 10,
      mistakes: prev.mistakes.filter((m) => m.id !== id),
    }));
  }, []);

  const getLessonProgress = useCallback(
    (bookSlug: BookSlug, lessonNumber: number) => {
      return study.progress[`${bookSlug}-${lessonNumber}`] ?? DEFAULT_PROGRESS;
    },
    [study.progress]
  );

  const resolvedTimeOfDay: TimeOfDay =
    prefs.timeMode === "auto" ? systemTime : prefs.timeMode;

  const settingsValue = useMemo<SettingsContextValue>(
    () => ({
      ...prefs,
      resolvedTimeOfDay,
      toggleFurigana,
      toggle3D,
      setBgMode,
      setTimeMode,
      setSpeechRate,
    }),
    [prefs, resolvedTimeOfDay, toggleFurigana, toggle3D, setBgMode, setTimeMode, setSpeechRate]
  );

  const appValue = useMemo<AppContextValue>(
    () => ({
      ...prefs,
      ...study,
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
    }),
    [
      prefs,
      study,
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
    ]
  );

  return (
    <SettingsContext.Provider value={settingsValue}>
      <AppContext.Provider value={appValue}>{children}</AppContext.Provider>
    </SettingsContext.Provider>
  );
}

export function useAppSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useAppSettings must be used inside AppProvider");
  return ctx;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
