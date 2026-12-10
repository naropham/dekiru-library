"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Volume2,
  Gamepad2,
  BookOpen,
  CheckCircle2,
  XCircle,
  Shuffle,
  PenTool,
} from "lucide-react";
import { HIRAGANA_LIST, KATAKANA_LIST } from "@/data/kana";
import { KanaChar } from "@/types/dekiru";
import { speakJapanese, playSfx } from "@/lib/speech";
import { WritingCanvas } from "@/components/study/WritingCanvas";
import { useApp } from "@/context/AppContext";
import { SeraButton } from "@/components/ui/SeraButton";
import { SeraModal } from "@/components/ui/SeraModal";

type AlphabetSectionId =
  | "hiragana-seion"
  | "hiragana-dakuon"
  | "hiragana-all"
  | "katakana-seion"
  | "both-scripts";

interface QuizQuestion {
  target: KanaChar;
  options: KanaChar[];
}

interface RailSectionMeta {
  id: AlphabetSectionId;
  order: string;
  glyph: string;
  label: string;
  shortLabel: string;
  jpLabel: string;
  count: number;
}

const HIRAGANA_SEION = HIRAGANA_LIST.filter((c) => c.group === "seion");
const HIRAGANA_DAKUON = HIRAGANA_LIST.filter((c) => c.group === "dakuon");
const ALL_KANA = [...HIRAGANA_LIST, ...KATAKANA_LIST];

const VOWEL_COLS = ["a", "i", "u", "e", "o"] as const;
const SEION_ROWS = ["a", "k", "s", "t", "n", "h", "m", "y", "r", "w", "n-end"] as const;
const DAKUON_ROWS = ["g", "z", "d", "b", "p"] as const;
const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

const SECTION_RAIL_GROUPS: Array<{ heading: string; items: RailSectionMeta[] }> = [
  {
    heading: "Hiragana · 平仮名",
    items: [
      {
        id: "hiragana-seion",
        order: "01",
        glyph: "あ",
        label: "Thanh âm (Seion)",
        shortLabel: "Hira cơ bản",
        jpLabel: "清音",
        count: HIRAGANA_SEION.length,
      },
      {
        id: "hiragana-dakuon",
        order: "02",
        glyph: "が",
        label: "Âm đục (が・ぱ)",
        shortLabel: "Âm đục",
        jpLabel: "濁音",
        count: HIRAGANA_DAKUON.length,
      },
      {
        id: "hiragana-all",
        order: "03",
        glyph: "平",
        label: "Đủ Hiragana",
        shortLabel: "Đủ Hira",
        jpLabel: "平仮名",
        count: HIRAGANA_LIST.length,
      },
    ],
  },
  {
    heading: "Katakana & Tổng hợp",
    items: [
      {
        id: "katakana-seion",
        order: "04",
        glyph: "ア",
        label: "Katakana cơ bản",
        shortLabel: "Katakana",
        jpLabel: "片仮名",
        count: KATAKANA_LIST.length,
      },
      {
        id: "both-scripts",
        order: "05",
        glyph: "全",
        label: "Cả 2 bảng chữ",
        shortLabel: "Cả 2 bảng",
        jpLabel: "五十音",
        count: ALL_KANA.length,
      },
    ],
  },
];

const FLAT_SECTIONS = SECTION_RAIL_GROUPS.flatMap((g) => g.items);

const KANA_SPECIAL_NOTES: Record<string, string> = {
  し: "Đọc nhẹ như 'si', tránh đọc thành 'sư' hay 'xì'.",
  ち: "Hàng T biến âm thành 'chi' (không có âm 'ti').",
  つ: "Bật hơi đầu lưỡi 'tsư', khác với 'su' (す).",
  ふ: "Thổi hơi nhẹ giữa hai môi, trung gian 'phư' và 'hư'.",
  を: "Chủ yếu làm trợ từ nối tân ngữ, đọc giống 'お (o)'.",
  ん: "Âm mũi đứng cuối từ, giữ đúng 1 nhịp phách.",
  が: "Dấu hai phẩy (゛ tenten) biến k/s/t/h thành g/z/d/b.",
  じ: "Âm đục của し, đọc 'di / ji' — phổ biến nhất trong từ vựng.",
  ば: "Hàng は thêm tenten (゛) tạo âm đục môi b.",
  ぱ: "Dấu tròn (゜ maru) chỉ dùng cho hàng は để tạo âm p.",
  シ: "2 chấm xếp dọc & nét hất từ dưới lên (khác ツ).",
  ツ: "2 chấm xếp ngang ở trên & nét kéo từ trên xuống.",
  ソ: "1 chấm trên + nét kéo xuống (khác ン hất lên).",
  ン: "1 chấm bên trái + nét dài hất từ dưới lên trên.",
  ヘ: "Hình dạng giống hệt へ trong Hiragana.",
};

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildRandomQuizQuestion(pool: KanaChar[], prevChar?: string): QuizQuestion {
  const candidates =
    pool.length > 1 && prevChar ? pool.filter((c) => c.char !== prevChar) : pool;
  const target = candidates[Math.floor(Math.random() * candidates.length)] ?? pool[0];

  // Pick 3 completely random distractors with distinct characters & romaji
  const distractorCandidates = shuffleArray(
    pool.filter((c) => c.char !== target.char && c.romaji !== target.romaji)
  );
  const distractors: KanaChar[] = [];
  const usedRomaji = new Set<string>([target.romaji]);
  for (const item of distractorCandidates) {
    if (!usedRomaji.has(item.romaji)) {
      distractors.push(item);
      usedRomaji.add(item.romaji);
      if (distractors.length === 3) break;
    }
  }

  // Shuffle all 4 choices so the correct answer changes position every single question
  const options = shuffleArray([target, ...distractors]);
  return { target, options };
}

/** Map a consonant row's characters into the 5 canonical Gojuon vowel columns (a, i, u, e, o). */
function mapRowToVowelSlots(chars: KanaChar[]): Array<KanaChar | null> {
  const slots: Array<KanaChar | null> = [null, null, null, null, null];
  for (const c of chars) {
    if (c.romaji === "n" || c.romaji.endsWith("a")) slots[0] = c;
    else if (c.romaji.endsWith("i")) slots[1] = c;
    else if (c.romaji.endsWith("u")) slots[2] = c;
    else if (c.romaji.endsWith("e")) slots[3] = c;
    else if (c.romaji.endsWith("o")) slots[4] = c;
  }
  return slots;
}

interface GojuonBoardProps {
  title: string;
  jpSubtitle: string;
  groups: readonly string[];
  chars: KanaChar[];
  activeChar?: string;
  onSelectChar: (c: KanaChar) => void;
  embedded?: boolean;
}

function GojuonBoard({
  title,
  jpSubtitle,
  groups,
  chars,
  activeChar,
  onSelectChar,
  embedded = false,
}: GojuonBoardProps) {
  const columns = useMemo(() => {
    const byGroup = new Map<string, KanaChar[]>();
    for (const item of chars) {
      const bucket = byGroup.get(item.row) ?? [];
      bucket.push(item);
      byGroup.set(item.row, bucket);
    }
    return groups
      .map((gKey) => {
        const groupChars = byGroup.get(gKey) ?? [];
        if (groupChars.length === 0) return null;
        const slots = mapRowToVowelSlots(groupChars);
        const leadChar = groupChars[0]?.char ?? "";
        return {
          key: gKey,
          labelJp: gKey === "n-end" ? leadChar : `${leadChar}行`,
          labelShort: leadChar,
          slots,
        };
      })
      .filter((col): col is NonNullable<typeof col> => col !== null);
  }, [groups, chars]);

  const isWideMatrix = columns.length > 6;

  const content = (
    <div className={embedded ? "space-y-3" : ""}>
      {/* Board Header */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 ${
          embedded
            ? "pb-1"
            : "border-b border-[#EFEAE0] bg-[#FAF7F0] px-5 py-3"
        }`}
      >
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-bold tracking-tight text-stone-900">{title}</h2>
          <span className="font-jp rounded border border-[#E5DFD3] bg-white px-2 py-0.5 text-[11px] font-semibold text-stone-600">
            {jpSubtitle}
          </span>
        </div>
        <div className="flex items-center gap-2.5 text-[11px] text-stone-500">
          <span className="hidden sm:inline text-stone-400">
            Bấm chữ để nghe phát âm &amp; tập viết
          </span>
          <span className="rounded border border-[#E5DFD3] bg-white px-2 py-0.5 font-mono font-semibold text-stone-600">
            {chars.length} chữ
          </span>
        </div>
      </div>

      {/* Desktop Unified Horizontal Gojuon Matrix (5 Vowel Rows × N Consonant Columns) */}
      <div className={embedded ? "hidden md:block" : "hidden bg-[#FAF7F0]/45 p-4 sm:p-5 md:block"}>
        {/* Top Consonant Column Headers */}
        <div
          className="mb-2 grid items-center gap-2"
          style={{
            gridTemplateColumns: `28px repeat(${columns.length}, minmax(0, 1fr))`,
          }}
        >
          <div aria-hidden="true" />
          {columns.map((col) => (
            <div key={col.key} title={col.labelJp} className="text-center">
              <span className="font-jp text-xs font-semibold text-stone-400">
                {col.labelShort}
              </span>
            </div>
          ))}
        </div>

        {/* 5 Vowel Rows (A, I, U, E, O) */}
        <div className="space-y-2">
          {VOWEL_COLS.map((vowel, vowelIdx) => (
            <div
              key={vowel}
              className="grid items-stretch gap-2"
              style={{
                gridTemplateColumns: `28px repeat(${columns.length}, minmax(0, 1fr))`,
              }}
            >
              <div className="flex items-center justify-center">
                <span className="font-mono text-[11px] font-semibold uppercase text-stone-400">
                  {vowel}
                </span>
              </div>

              {columns.map((col) => {
                const c = col.slots[vowelIdx];
                if (!c) {
                  return <div key={`${col.key}-${vowel}-empty`} aria-hidden="true" />;
                }
                const isSelected = activeChar === c.char;
                return (
                  <button
                    key={`${c.char}-${c.romaji}`}
                    type="button"
                    onClick={() => onSelectChar(c)}
                    title={`${c.char} (${c.romaji}) — ${c.strokes} nét · Bấm để xem chi tiết & tập viết`}
                    className={`group relative flex flex-col items-center justify-center rounded-xl border transition-all duration-150 ${
                      isWideMatrix ? "px-1.5 py-3" : "px-2 py-3.5"
                    } ${
                      isSelected
                        ? "border-[#B83B3E] bg-[#FDF5F5] shadow-sm"
                        : "border-[#E5DFD3] bg-[#FFFEFB] hover:-translate-y-0.5 hover:border-[#B83B3E] hover:bg-white hover:shadow-sm"
                    }`}
                  >
                    <span
                      className={`font-jp font-bold leading-none transition-colors ${
                        isWideMatrix
                          ? "text-[24px] lg:text-[28px]"
                          : "text-[26px] lg:text-[30px]"
                      } ${
                        isSelected
                          ? "text-[#B83B3E]"
                          : "text-stone-900 group-hover:text-[#B83B3E]"
                      }`}
                    >
                      {c.char}
                    </span>
                    <span className="mt-1.5 font-mono text-[11px] font-medium text-stone-500">
                      {c.romaji}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Mobile Compact 5-Column Vertical Gojuon Tiles */}
      <div className={embedded ? "space-y-2 md:hidden" : "space-y-2 bg-[#FAF7F0]/45 p-3 md:hidden"}>
        <div className="grid grid-cols-[36px_repeat(5,minmax(0,1fr))] gap-1.5 text-center font-mono text-[10px] font-semibold uppercase text-stone-400">
          <div aria-hidden="true" />
          {VOWEL_COLS.map((v) => (
            <div key={v}>{v}</div>
          ))}
        </div>
        {columns.map((col) => (
          <div
            key={`m-${col.key}`}
            className="grid grid-cols-[36px_repeat(5,minmax(0,1fr))] items-stretch gap-1.5"
          >
            <div className="flex items-center justify-center">
              <span className="font-jp text-xs font-semibold text-stone-400">
                {col.labelShort}
              </span>
            </div>
            {col.slots.map((c, idx) => {
              if (!c) return <div key={`m-${col.key}-empty-${idx}`} aria-hidden="true" />;
              const isSelected = activeChar === c.char;
              return (
                <button
                  key={`m-${c.char}-${c.romaji}`}
                  type="button"
                  onClick={() => onSelectChar(c)}
                  className={`flex flex-col items-center justify-center rounded-lg border py-2 transition-colors ${
                    isSelected
                      ? "border-[#B83B3E] bg-[#FDF5F5]"
                      : "border-[#E5DFD3] bg-[#FFFEFB] active:bg-[#FAF7F0]"
                  }`}
                >
                  <span
                    className={`font-jp text-xl font-bold leading-none ${
                      isSelected ? "text-[#B83B3E]" : "text-stone-900"
                    }`}
                  >
                    {c.char}
                  </span>
                  <span className="mt-1 font-mono text-[10px] text-stone-500">{c.romaji}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );

  if (embedded) return content;

  return <section className="card-3d overflow-hidden">{content}</section>;
}

export default function AlphabetPage() {
  const { addXp, speechRate } = useApp();
  const [section, setSection] = useState<AlphabetSectionId>("hiragana-seion");
  const [mode, setMode] = useState<"chart" | "quiz">("chart");
  const [modalChar, setModalChar] = useState<KanaChar | null>(null);

  const isHiraganaSection = section.startsWith("hiragana-");

  const activeSectionMeta = useMemo(
    () => FLAT_SECTIONS.find((s) => s.id === section) ?? FLAT_SECTIONS[0],
    [section]
  );

  const list = useMemo(() => {
    if (section === "hiragana-seion") return HIRAGANA_SEION;
    if (section === "hiragana-dakuon") return HIRAGANA_DAKUON;
    if (section === "hiragana-all") return HIRAGANA_LIST;
    if (section === "katakana-seion") return KATAKANA_LIST;
    return ALL_KANA;
  }, [section]);

  // Quiz state (deterministic initial value for SSR, randomized immediately on client)
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizStreak, setQuizStreak] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState<"correct" | "wrong" | null>(null);
  const [selectedChar, setSelectedChar] = useState<string | null>(null);
  const [question, setQuestion] = useState<QuizQuestion>(() => ({
    target: HIRAGANA_LIST[0],
    options: HIRAGANA_LIST.slice(0, 4),
  }));

  const nextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearPendingTimer = useCallback(() => {
    if (nextTimerRef.current) {
      clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
  }, []);

  const loadNextQuestion = useCallback(
    (pool: KanaChar[], prevChar?: string) => {
      clearPendingTimer();
      setQuizFeedback(null);
      setSelectedChar(null);
      setQuestion(buildRandomQuizQuestion(pool, prevChar));
    },
    [clearPendingTimer]
  );

  // Randomize fresh question whenever pool changes or when entering Quiz mode
  useEffect(() => {
    loadNextQuestion(list);
    return clearPendingTimer;
  }, [list, mode, loadNextQuestion, clearPendingTimer]);

  const currentQuizChar = question.target;
  const quizOptions = question.options;

  const handleOpenChar = (c: KanaChar) => {
    setModalChar(c);
    speakJapanese(c.char, { rate: speechRate });
  };

  const handleQuizAnswer = (opt: KanaChar) => {
    if (quizFeedback) return;
    setSelectedChar(opt.char);

    if (opt.char === currentQuizChar.char) {
      playSfx("correct");
      setQuizFeedback("correct");
      setQuizScore((s) => s + 1);
      setQuizStreak((st) => st + 1);
      addXp(10);
    } else {
      playSfx("wrong");
      setQuizFeedback("wrong");
      setQuizStreak(0);
    }

    clearPendingTimer();
    nextTimerRef.current = setTimeout(() => {
      setQuizIndex((i) => i + 1);
      loadNextQuestion(list, currentQuizChar.char);
    }, 850);
  };

  return (
    <div className="w-full space-y-5">
      {/* Editorial Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5DFD3] pb-3.5">
        <div className="flex flex-wrap items-center gap-3.5">
          <div className="flex items-center gap-2">
            <h1 className="font-handwriting text-xl font-semibold tracking-[0.12em] text-stone-900 sm:text-2xl">
              五十音
            </h1>
            <span
              title="Bảng chữ cái Hiragana & Katakana"
              className="font-handwriting inline-flex select-none items-center justify-center rounded-[2px] border-[1.5px] border-[#B83B3E] px-1 py-0.5 text-[10px] font-semibold leading-none text-[#B83B3E]"
            >
              仮名
            </span>
          </div>

          {/* Primary Mode Segmented Control */}
          <div className="inline-flex items-center gap-1 rounded-lg border border-[#E5DFD3] bg-[#F3EEE4] p-1">
            <button
              type="button"
              onClick={() => setMode("chart")}
              className={`inline-flex whitespace-nowrap items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                mode === "chart"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Bảng chữ
            </button>
            <button
              type="button"
              onClick={() => setMode("quiz")}
              className={`inline-flex whitespace-nowrap items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                mode === "quiz"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <Gamepad2 className="h-3.5 w-3.5" />
              Phản xạ
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Script Quick Segmented Switcher */}
          <div className="inline-flex items-center gap-1 rounded-lg border border-[#E5DFD3] bg-[#F3EEE4] p-1">
            <button
              type="button"
              onClick={() =>
                setSection((prev) =>
                  prev.startsWith("hiragana-") ? prev : "hiragana-seion"
                )
              }
              className={`inline-flex whitespace-nowrap items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                isHiraganaSection
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <span className="font-jp">あ</span> Hiragana
            </button>
            <button
              type="button"
              onClick={() => setSection("katakana-seion")}
              className={`inline-flex whitespace-nowrap items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                section === "katakana-seion"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <span className="font-jp">ア</span> Katakana
            </button>
            <button
              type="button"
              onClick={() => setSection("both-scripts")}
              className={`inline-flex whitespace-nowrap items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                section === "both-scripts"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <span className="font-jp">全</span> Cả 2
            </button>
          </div>

          {isHiraganaSection && (
            <button
              type="button"
              onClick={() =>
                setSection((prev) =>
                  prev === "hiragana-all" || prev === "hiragana-dakuon"
                    ? "hiragana-seion"
                    : "hiragana-all"
                )
              }
              className={`inline-flex whitespace-nowrap items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                section === "hiragana-all" || section === "hiragana-dakuon"
                  ? "border-[#1C1917] bg-[#1C1917] text-white"
                  : "border-[#DDD6C8] bg-white text-stone-700 hover:border-stone-500 hover:text-stone-950"
              }`}
            >
              {section === "hiragana-all" ? (
                "Ẩn âm đục (Dakuon)"
              ) : section === "hiragana-dakuon" ? (
                "Về thanh âm (46)"
              ) : (
                <>
                  + Âm đục (<span className="font-jp">が・ぱ</span>)
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Main Layout: Desktop Collapsible 54px -> 228px Left Icon Rail + Workspace */}
      <div className="grid gap-4 lg:grid-cols-[54px_minmax(0,1fr)] lg:items-start">
        <aside className="relative z-30 hidden overflow-visible lg:sticky lg:top-16 lg:block">
          <nav
            aria-label="Chọn bảng chữ cái Kana"
            className="group/rail relative w-[54px] overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FFFEFB] p-2 transition-[width,box-shadow] duration-200 ease-out hover:w-[228px] hover:shadow-lg focus-within:w-[228px] focus-within:shadow-lg"
          >
            <div className="space-y-2.5">
              {SECTION_RAIL_GROUPS.map((group, groupIdx) => (
                <div
                  key={group.heading}
                  className={groupIdx > 0 ? "border-t border-[#EFEAE0] pt-2.5" : ""}
                >
                  <p className="max-h-0 overflow-hidden whitespace-nowrap px-2 text-[10px] font-semibold uppercase tracking-wider text-stone-400 opacity-0 transition-all duration-200 group-hover/rail:mb-1.5 group-hover/rail:max-h-5 group-hover/rail:opacity-100 group-focus-within/rail:mb-1.5 group-focus-within/rail:max-h-5 group-focus-within/rail:opacity-100">
                    {group.heading}
                  </p>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const active = section === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          title={`${item.order}. ${item.label} — ${item.jpLabel} (${item.count} chữ)`}
                          onClick={() => setSection(item.id)}
                          className={`flex h-8 w-full items-center justify-between gap-2 rounded-lg px-1.5 text-left text-[12.5px] transition-colors ${
                            active
                              ? "bg-[#1C1917] font-semibold text-white"
                              : "font-medium text-stone-600 hover:bg-[#F4EFE5] hover:text-stone-950"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`font-jp flex h-6 w-6 shrink-0 items-center justify-center rounded text-[11px] font-bold ${
                                active
                                  ? "bg-white/15 text-white"
                                  : "bg-[#F3EEE4] text-stone-700"
                              }`}
                            >
                              {item.glyph}
                            </span>
                            <span className="truncate whitespace-nowrap opacity-0 transition-opacity duration-150 group-hover/rail:opacity-100 group-focus-within/rail:opacity-100">
                              {item.label}
                            </span>
                          </span>
                          <span
                            className={`shrink-0 font-mono text-[10px] opacity-0 transition-opacity duration-150 group-hover/rail:opacity-100 group-focus-within/rail:opacity-100 ${
                              active ? "text-stone-300" : "text-stone-400"
                            }`}
                          >
                            {item.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </nav>
        </aside>

        {/* Mobile / Tablet Compact Horizontal Kana Table Strip */}
        <nav
          aria-label="Chọn bảng chữ cái Kana"
          className="flex w-full items-center gap-1 overflow-x-auto rounded-xl border border-[#E5DFD3] bg-[#FFFEFB] p-1.5 lg:hidden"
        >
          {FLAT_SECTIONS.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                  active
                    ? "bg-[#1C1917] font-semibold text-white"
                    : "font-medium text-stone-600 hover:bg-[#F4EFE5]"
                }`}
              >
                <span
                  className={`font-jp flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold ${
                    active ? "bg-white/15 text-white" : "bg-[#F3EEE4] text-stone-700"
                  }`}
                >
                  {item.glyph}
                </span>
                <span className="whitespace-nowrap">{item.shortLabel}</span>
                <span
                  className={`font-mono text-[10px] ${
                    active ? "text-stone-300" : "text-stone-400"
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Main Active Workspace */}
        <div className="min-w-0 space-y-5">
          {/* Mode 1: Unified Horizontal Gojuon Boards (Click any tile to open Detail & Writing Modal) */}
          {mode === "chart" && (
            <div className="space-y-4">
              {section === "both-scripts" ? (
                <>
                  <GojuonBoard
                    title="Hiragana · Thanh âm (Seion)"
                    jpSubtitle="平仮名・清音"
                    groups={SEION_ROWS}
                    chars={HIRAGANA_SEION}
                    activeChar={modalChar?.char}
                    onSelectChar={handleOpenChar}
                  />
                  <GojuonBoard
                    title="Katakana · Thanh âm (Seion)"
                    jpSubtitle="片仮名・清音"
                    groups={SEION_ROWS}
                    chars={KATAKANA_LIST}
                    activeChar={modalChar?.char}
                    onSelectChar={handleOpenChar}
                  />
                  <div className="max-w-3xl">
                    <GojuonBoard
                      title="Hiragana · Âm đục & Bán đục (Dakuon)"
                      jpSubtitle="濁音・半濁音"
                      groups={DAKUON_ROWS}
                      chars={HIRAGANA_DAKUON}
                      activeChar={modalChar?.char}
                      onSelectChar={handleOpenChar}
                    />
                  </div>
                </>
              ) : section === "hiragana-all" ? (
                <section className="card-3d overflow-hidden">
                  <div className="space-y-5 bg-[#FAF7F0]/45 p-4 sm:p-5">
                    <GojuonBoard
                      title="Hiragana · Thanh âm (Seion)"
                      jpSubtitle="平仮名・清音"
                      groups={SEION_ROWS}
                      chars={HIRAGANA_SEION}
                      activeChar={modalChar?.char}
                      onSelectChar={handleOpenChar}
                      embedded
                    />
                    <div className="border-t border-[#E5DFD3] pt-4">
                      <div className="max-w-[560px]">
                        <GojuonBoard
                          title="Hiragana · Âm đục & Bán đục (Dakuon)"
                          jpSubtitle="濁音・半濁音"
                          groups={DAKUON_ROWS}
                          chars={HIRAGANA_DAKUON}
                          activeChar={modalChar?.char}
                          onSelectChar={handleOpenChar}
                          embedded
                        />
                      </div>
                    </div>
                  </div>
                </section>
              ) : section === "hiragana-dakuon" ? (
                <div className="mx-auto max-w-3xl">
                  <GojuonBoard
                    title="Hiragana · Âm đục & Bán đục (Dakuon)"
                    jpSubtitle="濁音・半濁音"
                    groups={DAKUON_ROWS}
                    chars={HIRAGANA_DAKUON}
                    activeChar={modalChar?.char}
                    onSelectChar={handleOpenChar}
                  />
                </div>
              ) : (
                <GojuonBoard
                  title={
                    section === "katakana-seion"
                      ? "Katakana · Thanh âm (Seion)"
                      : "Hiragana · Thanh âm (Seion)"
                  }
                  jpSubtitle={section === "katakana-seion" ? "片仮名・清音" : "平仮名・清音"}
                  groups={SEION_ROWS}
                  chars={list}
                  activeChar={modalChar?.char}
                  onSelectChar={handleOpenChar}
                />
              )}
            </div>
          )}

          {/* Mode 2: 2-Column Symmetrical Reaction Quiz (Matches Conjugation Practice Studio) */}
          {mode === "quiz" && (
            <div className="card-3d w-full p-5 sm:p-6">
              {/* Top Quiz Toolbar */}
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAE0] pb-4 text-xs font-semibold">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[#1C1917] px-2.5 py-1 text-white">
                    Câu {quizIndex + 1}
                  </span>
                  <span className="rounded-md border border-[#E5DFD3] bg-[#FAF7F0] px-2.5 py-1 text-stone-700">
                    {activeSectionMeta.label} · {list.length} chữ
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-[#CFE3D7] bg-[#F4FAF6] px-2.5 py-1 text-[#23533C]">
                    Điểm: {quizScore} (+10 XP/câu)
                  </span>
                  <span className="rounded-md border border-[#E5DFD3] bg-white px-2.5 py-1 text-stone-600">
                    Chuỗi: {quizStreak}
                  </span>
                </div>
              </div>

              {/* Symmetrical 2-Column Practice View */}
              <div className="grid items-center gap-6 lg:grid-cols-12">
                {/* Left Panel: Target Kana Display & Audio Controls */}
                <div className="flex flex-col items-center justify-center rounded-xl border border-[#E5DFD3] bg-[#FAF7F0] px-6 py-7 text-center lg:col-span-5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                    Nhận diện ký tự Kana
                  </p>

                  <div className="my-4 flex h-32 w-32 items-center justify-center rounded-xl border border-[#E5DFD3] bg-[#FFFEFB] font-jp text-7xl font-bold text-stone-900">
                    {currentQuizChar.char}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <SeraButton
                      variant="outline"
                      size="sm"
                      onClick={() => speakJapanese(currentQuizChar.char, { rate: speechRate })}
                    >
                      <Volume2 className="h-3.5 w-3.5" /> Nghe phát âm
                    </SeraButton>
                    <SeraButton
                      variant="ghost"
                      size="sm"
                      onClick={() => loadNextQuestion(list, currentQuizChar.char)}
                    >
                      <Shuffle className="h-3.5 w-3.5" /> Đổi chữ khác
                    </SeraButton>
                  </div>
                </div>

                {/* Right Panel: Prompt, 2x2 Option Grid & Feedback */}
                <div className="flex flex-col justify-between space-y-4 lg:col-span-7">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                      Trắc nghiệm phản xạ
                    </p>
                    <h2 className="mt-0.5 text-base font-bold tracking-tight text-stone-900 sm:text-lg">
                      Chữ tiếng Nhật này đọc là gì?
                    </h2>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {quizOptions.map((opt, idx) => {
                      const isSelected = selectedChar === opt.char;
                      const isRightChoice = opt.char === currentQuizChar.char;
                      let optionStyle =
                        "border-[#E5DFD3] bg-[#FFFEFB] text-stone-900 hover:border-[#1C1917] hover:bg-white";
                      let badgeStyle = "bg-[#F3EEE4] text-stone-700";

                      if (quizFeedback) {
                        if (isRightChoice) {
                          optionStyle = "border-[#2F6B4F] bg-[#F4FAF6] text-[#23533C]";
                          badgeStyle = "bg-[#2F6B4F] text-white";
                        } else if (isSelected) {
                          optionStyle = "border-[#B83B3E] bg-[#FDF5F5] text-[#9E2E31]";
                          badgeStyle = "bg-[#B83B3E] text-white";
                        } else {
                          optionStyle =
                            "border-[#EFEAE0] bg-[#FAF7F0]/60 text-stone-400 opacity-75";
                          badgeStyle = "bg-[#EFEAE0] text-stone-400";
                        }
                      }

                      return (
                        <button
                          key={`${opt.char}-${idx}`}
                          type="button"
                          disabled={Boolean(quizFeedback)}
                          onClick={() => handleQuizAnswer(opt)}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-3.5 text-left transition-colors ${optionStyle}`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xs font-bold ${badgeStyle}`}
                            >
                              {OPTION_LETTERS[idx]}
                            </span>
                            <span className="text-lg font-bold uppercase tracking-wider">
                              {opt.romaji}
                            </span>
                          </span>
                          {quizFeedback && isRightChoice && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2F6B4F]" />
                          )}
                          {quizFeedback && isSelected && !isRightChoice && (
                            <XCircle className="h-4 w-4 shrink-0 text-[#B83B3E]" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="min-h-[52px]">
                    {quizFeedback ? (
                      <div
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs font-semibold ${
                          quizFeedback === "correct"
                            ? "border-[#CFE3D7] bg-[#F4FAF6] text-[#23533C]"
                            : "border-[#ECD0D1] bg-[#FDF5F5] text-[#9E2E31]"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          {quizFeedback === "correct" ? (
                            <>
                              <CheckCircle2 className="h-4 w-4 shrink-0" />
                              Chính xác! +10 XP
                            </>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4 shrink-0" />
                              Đáp án đúng:{" "}
                              <span className="uppercase">{currentQuizChar.romaji}</span>
                            </>
                          )}
                        </span>
                        <span className="font-jp font-normal opacity-90">
                          {currentQuizChar.exampleWord} ({currentQuizChar.exampleReading}) —{" "}
                          {currentQuizChar.exampleMeaning}
                        </span>
                      </div>
                    ) : (
                      <p className="rounded-xl border border-[#EFEAE0] bg-[#FAF7F0]/70 px-4 py-3 text-xs text-stone-500">
                        Chọn cách đọc Romaji tương ứng hoặc nhấn{" "}
                        <strong className="font-semibold text-stone-700">Nghe phát âm</strong> để
                        làm quen mặt chữ.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Editorial Modal: Character Detail + Interactive Writing Canvas */}
      <SeraModal
        isOpen={Boolean(modalChar)}
        onClose={() => setModalChar(null)}
        title={
          modalChar
            ? `Chữ ${modalChar.char} (${modalChar.romaji.toUpperCase()})`
            : undefined
        }
        description={
          modalChar
            ? `${modalChar.strokes} nét viết · Đọc gần giống "${modalChar.viHint}"`
            : undefined
        }
        size="lg"
        footer={
          modalChar && (
            <>
              <SeraButton
                variant="outline"
                size="sm"
                onClick={() => speakJapanese(modalChar.char, { rate: speechRate })}
              >
                <Volume2 className="h-3.5 w-3.5" /> Nghe lại
              </SeraButton>
              <SeraButton size="sm" onClick={() => setModalChar(null)}>
                Đóng
              </SeraButton>
            </>
          )
        }
      >
        {modalChar && (
          <div className="grid items-center gap-6 sm:grid-cols-2">
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex h-20 w-20 items-center justify-center rounded-xl border border-[#E5DFD3] bg-[#FAF7F0] font-jp text-5xl font-bold text-stone-900">
                  {modalChar.char}
                </div>
                <div>
                  <p className="text-2xl font-bold uppercase tracking-wider text-stone-900">
                    {modalChar.romaji}
                  </p>
                  <SeraButton
                    variant="secondary"
                    size="sm"
                    className="mt-1.5"
                    onClick={() => speakJapanese(modalChar.char, { rate: speechRate })}
                  >
                    <Volume2 className="h-3.5 w-3.5" /> Đọc âm
                  </SeraButton>
                </div>
              </div>

              <div className="rounded-lg border border-[#E5DFD3] bg-[#FAF7F0] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                  Mẹo ghi nhớ
                </p>
                <p className="mt-1 text-sm text-stone-800">{modalChar.mnemonic}</p>
              </div>

              {KANA_SPECIAL_NOTES[modalChar.char] && (
                <div className="rounded-lg border border-[#E6DAC4] bg-[#FBF6EC] p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B5437]">
                    Lưu ý phát âm / Phân biệt
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-stone-700">
                    {KANA_SPECIAL_NOTES[modalChar.char]}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between rounded-lg border border-[#E5DFD3] bg-[#FFFEFB] p-3.5">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                    Từ ví dụ
                  </p>
                  <p className="font-jp mt-0.5 text-base font-bold text-stone-900">
                    {modalChar.exampleWord}{" "}
                    <span className="font-sans text-xs font-normal text-stone-500">
                      ({modalChar.exampleReading})
                    </span>
                  </p>
                  <p className="text-xs font-medium text-[#23533C]">
                    {modalChar.exampleMeaning}
                  </p>
                </div>
                <SeraButton
                  variant="outline"
                  size="sm"
                  onClick={() => speakJapanese(modalChar.exampleWord, { rate: speechRate })}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                </SeraButton>
              </div>
            </div>

            <div className="flex flex-col items-center">
              <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-stone-500">
                <PenTool className="h-3.5 w-3.5 text-stone-400" />
                Tập viết trực tiếp trên ô ly ({modalChar.strokes} nét)
              </p>
              <WritingCanvas character={modalChar.char} size={230} />
            </div>
          </div>
        )}
      </SeraModal>
    </div>
  );
}
