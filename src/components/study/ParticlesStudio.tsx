"use client";

import React, { useMemo, useState } from "react";
import {
  BookMarked,
  Check,
  ChevronDown,
  ChevronUp,
  Layers,
  Scale,
  Search,
  Sparkles,
  Table2,
  Volume2,
  X,
} from "lucide-react";
import type { JlptLevel } from "@/data/conjugation";
import {
  PARTICLE_CATEGORIES,
  type ParticleCategoryId,
  type ParticleUsage,
} from "@/data/topics/types";
import { PARTICLE_ENTRIES, PARTICLE_VS_CARDS } from "@/data/topics/particlesData";
import { speakJapanese } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

interface ParticlesStudioProps {
  showKana: boolean;
}

type StudioSubTab = "encyclopedia" | "compare" | "matrix";

const ALL_LEVELS: JlptLevel[] = ["N5", "N4", "N3", "N2"];

const LEVEL_SUBTITLES: Record<JlptLevel, string> = {
  N5: "Nền tảng sống còn",
  N4: "Mở rộng sơ cấp",
  N3: "Sắc thái trung cấp",
  N2: "Văn viết & ghép nâng cao",
};

function getLevelBadgeClass(lv: JlptLevel): string {
  if (lv === "N5") return "border-emerald-200 bg-emerald-100 text-emerald-800";
  if (lv === "N4") return "border-sky-200 bg-sky-100 text-sky-800";
  if (lv === "N3") return "border-violet-200 bg-violet-100 text-violet-800";
  return "border-rose-200 bg-rose-100 text-rose-800";
}

function getLevelCheckClass(lv: JlptLevel): string {
  if (lv === "N5") return "border-emerald-400 bg-emerald-400 text-zinc-950";
  if (lv === "N4") return "border-sky-400 bg-sky-400 text-zinc-950";
  if (lv === "N3") return "border-violet-400 bg-violet-400 text-zinc-950";
  return "border-rose-400 bg-rose-400 text-zinc-950";
}

function getCategoryLabel(catId: ParticleCategoryId): string {
  const found = PARTICLE_CATEGORIES.find((c) => c.id === catId);
  return found ? `${found.label} (${found.jpLabel})` : catId;
}

const VS_SIDE_TONES = [
  "border-emerald-200 bg-emerald-50/50",
  "border-sky-200 bg-sky-50/50",
  "border-violet-200 bg-violet-50/50",
  "border-amber-200 bg-amber-50/50",
];

export function ParticlesStudio({ showKana }: ParticlesStudioProps) {
  const { speechRate } = useApp();

  const [subTab, setSubTab] = useState<StudioSubTab>("encyclopedia");
  const [selectedLevels, setSelectedLevels] = useState<JlptLevel[]>([...ALL_LEVELS]);
  const [activeCategory, setActiveCategory] = useState<"all" | ParticleCategoryId>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyCrossLevel, setOnlyCrossLevel] = useState(false);
  const [expandedHiddenIds, setExpandedHiddenIds] = useState<Record<string, boolean>>({});
  const [showAllCompare, setShowAllCompare] = useState(false);

  const isAllLevelsSelected = selectedLevels.length === ALL_LEVELS.length;

  const usageCountByLevel = useMemo(() => {
    const counts: Record<JlptLevel, number> = { N5: 0, N4: 0, N3: 0, N2: 0 };
    for (const entry of PARTICLE_ENTRIES) {
      for (const usage of entry.usages) {
        counts[usage.level] += 1;
      }
    }
    return counts;
  }, []);

  const totalUsagesCount = useMemo(
    () => PARTICLE_ENTRIES.reduce((sum, entry) => sum + entry.usages.length, 0),
    []
  );

  const toggleLevel = (lv: JlptLevel) => {
    const exists = selectedLevels.includes(lv);
    if (exists && selectedLevels.length === 1) return;
    const next = exists
      ? selectedLevels.filter((x) => x !== lv)
      : [...selectedLevels, lv].sort((a, b) => ALL_LEVELS.indexOf(a) - ALL_LEVELS.indexOf(b));
    setSelectedLevels(next);
  };

  const toggleAllLevels = () => {
    if (isAllLevelsSelected) {
      setSelectedLevels(["N5"]);
    } else {
      setSelectedLevels([...ALL_LEVELS]);
    }
  };

  const normQuery = searchQuery.trim().toLowerCase();

  // Filtered encyclopedia entries with level-split usages
  const filteredEntries = useMemo(() => {
    return PARTICLE_ENTRIES.map((entry) => {
      const matchingLevelUsages = entry.usages.filter((u) => selectedLevels.includes(u.level));
      const otherLevelUsages = entry.usages.filter((u) => !selectedLevels.includes(u.level));
      return {
        entry,
        matchingLevelUsages,
        otherLevelUsages,
      };
    }).filter(({ entry, matchingLevelUsages }) => {
      if (matchingLevelUsages.length === 0) return false;
      if (activeCategory !== "all" && entry.category !== activeCategory) return false;
      if (onlyCrossLevel && !entry.isCrossLevel) return false;
      if (!normQuery) return true;

      if (
        entry.particle.toLowerCase().includes(normQuery) ||
        entry.reading.toLowerCase().includes(normQuery) ||
        entry.coreSummary.toLowerCase().includes(normQuery)
      ) {
        return true;
      }

      return entry.usages.some(
        (u) =>
          u.title.toLowerCase().includes(normQuery) ||
          u.explanation.toLowerCase().includes(normQuery) ||
          (u.formula?.toLowerCase().includes(normQuery) ?? false) ||
          u.exampleJp.toLowerCase().includes(normQuery) ||
          u.exampleVi.toLowerCase().includes(normQuery)
      );
    });
  }, [selectedLevels, activeCategory, onlyCrossLevel, normQuery]);

  // Filtered comparative cards
  const filteredVsCards = useMemo(() => {
    return PARTICLE_VS_CARDS.filter((card) => {
      if (!showAllCompare && !card.levels.some((lv) => selectedLevels.includes(lv))) {
        return false;
      }
      if (!normQuery) return true;
      return (
        card.pair.toLowerCase().includes(normQuery) ||
        card.summary.toLowerCase().includes(normQuery) ||
        card.quickRule.toLowerCase().includes(normQuery) ||
        card.sides.some(
          (s) =>
            s.label.toLowerCase().includes(normQuery) ||
            s.rule.toLowerCase().includes(normQuery) ||
            s.exampleJp.toLowerCase().includes(normQuery) ||
            s.exampleVi.toLowerCase().includes(normQuery)
        )
      );
    });
  }, [selectedLevels, showAllCompare, normQuery]);

  // Level-by-level cheat sheet rows
  const matrixByLevel = useMemo(() => {
    return selectedLevels.map((lv) => {
      const rows: Array<{
        particle: string;
        reading: string;
        category: ParticleCategoryId;
        isCrossLevel: boolean;
        usage: ParticleUsage;
      }> = [];

      for (const entry of PARTICLE_ENTRIES) {
        if (activeCategory !== "all" && entry.category !== activeCategory) continue;
        for (const usage of entry.usages) {
          if (usage.level !== lv) continue;
          if (normQuery) {
            const hay =
              `${entry.particle} ${entry.reading} ${usage.title} ${usage.formula ?? ""} ${usage.explanation} ${usage.exampleJp} ${usage.exampleVi}`.toLowerCase();
            if (!hay.includes(normQuery)) continue;
          }
          rows.push({
            particle: entry.particle,
            reading: entry.reading,
            category: entry.category,
            isCrossLevel: entry.isCrossLevel,
            usage,
          });
        }
      }
      return { level: lv, rows };
    });
  }, [selectedLevels, activeCategory, normQuery]);

  const toggleExpandHidden = (entryId: string) => {
    setExpandedHiddenIds((prev) => ({ ...prev, [entryId]: !prev[entryId] }));
  };

  const jumpToParticle = (particleId: string) => {
    setSubTab("encyclopedia");
    setActiveCategory("all");
    setOnlyCrossLevel(false);
    setSearchQuery("");
    const target = PARTICLE_ENTRIES.find((p) => p.id === particleId);
    if (target && !target.levels.some((lv) => selectedLevels.includes(lv))) {
      setSelectedLevels((prev) =>
        [...prev, target.levels[0]].sort((a, b) => ALL_LEVELS.indexOf(a) - ALL_LEVELS.indexOf(b))
      );
    }
    setTimeout(() => {
      const el = document.getElementById(`particle-card-${particleId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 60);
  };

  return (
    <div className="space-y-4">
      {/* ================================================================= */}
      {/* TOP CONTROL CARD: MULTI-SELECT LEVELS + SUB-VIEWS                 */}
      {/* ================================================================= */}
      <div className="card-3d space-y-4 rounded-2xl p-4 sm:p-5">
        {/* Header + Sub-tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-zinc-200/80 pb-3.5">
          <div>
            <div className="flex items-center gap-2">
              <span className="sera-aurora-text font-mono text-xs font-extrabold">01</span>
              <h2 className="sera-aurora-text text-sm font-black sm:text-base">
                Tổng hợp Trợ từ tiếng Nhật đa cấp độ ({PARTICLE_ENTRIES.length} trợ từ •{" "}
                {totalUsagesCount} cách dùng)
              </h2>
            </div>
            <p className="mt-0.5 text-[11.5px] font-medium text-zinc-500">
              Chọn 1 hoặc nhiều cấp JLPT — trợ từ dùng chung nhiều cấp (như{" "}
              <span className="font-jp font-bold text-zinc-800">に・で・を・が・は・と・の・も</span>)
              tự động hiển thị đúng cách dùng của cấp bạn chọn và cho phép mở rộng cấp cao hơn khi cần.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-zinc-200/90 bg-zinc-100/80 p-1 text-xs font-bold">
            <button
              type="button"
              onClick={() => setSubTab("encyclopedia")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
                subTab === "encyclopedia"
                  ? "bg-zinc-900 text-white shadow-sm"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              <BookMarked className="h-3.5 w-3.5" />
              Kho trợ từ
            </button>
            <button
              type="button"
              onClick={() => setSubTab("compare")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
                subTab === "compare"
                  ? "bg-zinc-900 text-white shadow-sm"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              <Scale className="h-3.5 w-3.5" />
              13 Cặp dễ nhầm
            </button>
            <button
              type="button"
              onClick={() => setSubTab("matrix")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
                subTab === "matrix"
                  ? "bg-zinc-900 text-white shadow-sm"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Bảng tra theo N
            </button>
          </div>
        </div>

        {/* Multi-Select JLPT Dark Toggle Cards */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {ALL_LEVELS.map((lv) => {
            const checked = selectedLevels.includes(lv);
            return (
              <button
                key={lv}
                type="button"
                onClick={() => toggleLevel(lv)}
                className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-all ${
                  checked
                    ? "border-zinc-900 bg-zinc-900 text-white shadow-sm"
                    : "border-zinc-200/90 bg-white/90 text-zinc-700 hover:border-zinc-400"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="text-sm font-black">{lv}</span>
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                      checked ? getLevelCheckClass(lv) : "border-zinc-300 bg-white"
                    }`}
                  >
                    {checked && <Check className="h-3 w-3 stroke-[3]" />}
                  </span>
                </div>
                <p
                  className={`mt-0.5 text-[10.5px] font-semibold ${
                    checked ? "text-zinc-300" : "text-zinc-500"
                  }`}
                >
                  {LEVEL_SUBTITLES[lv]}
                </p>
                <p
                  className={`mt-0.5 font-mono text-[10px] font-bold ${
                    checked ? "text-amber-300" : "text-zinc-400"
                  }`}
                >
                  {usageCountByLevel[lv]} cách dùng
                </p>
              </button>
            );
          })}

          <button
            type="button"
            onClick={toggleAllLevels}
            className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-all ${
              isAllLevelsSelected
                ? "border-zinc-900 bg-zinc-900 text-white shadow-sm"
                : "border-zinc-200/90 bg-white/90 text-zinc-700 hover:border-zinc-400"
            }`}
          >
            <div className="flex w-full items-center justify-between gap-1">
              <span className="text-sm font-black">Tất cả 4 cấp</span>
              <span
                className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                  isAllLevelsSelected
                    ? "border-amber-400 bg-amber-400 text-zinc-950"
                    : "border-zinc-300 bg-white"
                }`}
              >
                {isAllLevelsSelected && <Check className="h-3 w-3 stroke-[3]" />}
              </span>
            </div>
            <p
              className={`mt-0.5 text-[10.5px] font-semibold ${
                isAllLevelsSelected ? "text-zinc-300" : "text-zinc-500"
              }`}
            >
              Xem xuyên suốt hệ thống
            </p>
            <p
              className={`mt-0.5 font-mono text-[10px] font-bold ${
                isAllLevelsSelected ? "text-amber-300" : "text-zinc-400"
              }`}
            >
              {totalUsagesCount} cách dùng
            </p>
          </button>
        </div>

        {/* Search + Category Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm trợ từ (に, で, しか, noni, địa điểm, nguyên nhân...)"
              className="w-full rounded-xl border border-zinc-200 bg-white py-1.5 pl-8 pr-8 text-xs font-semibold text-zinc-800 outline-none focus:border-zinc-900"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                aria-label="Xóa tìm kiếm"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {subTab === "encyclopedia" && (
            <button
              type="button"
              onClick={() => setOnlyCrossLevel((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                onlyCrossLevel
                  ? "border-amber-400 bg-amber-100 text-amber-950"
                  : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
              }`}
            >
              <Layers className="h-3.5 w-3.5 text-amber-600" />
              Chỉ xem trợ từ dùng chung nhiều cấp
            </button>
          )}

          {subTab === "compare" && (
            <button
              type="button"
              onClick={() => setShowAllCompare((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                showAllCompare
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              {showAllCompare ? "Đang hiện đủ 13 cặp" : "Hiện đủ toàn bộ 13 cặp"}
            </button>
          )}
        </div>

        {/* 6 Linguistic Category Chips (for Encyclopedia & Matrix) */}
        {subTab !== "compare" && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-all ${
                activeCategory === "all"
                  ? "border-zinc-900 bg-zinc-900 text-white"
                  : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
              }`}
            >
              Tất cả 6 nhóm chức năng
            </button>
            {PARTICLE_CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  title={cat.shortDesc}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-all ${
                    active
                      ? "border-zinc-900 bg-zinc-900 text-white"
                      : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                  }`}
                >
                  {cat.label}{" "}
                  <span className={`font-jp ${active ? "text-zinc-300" : "text-zinc-400"}`}>
                    ({cat.jpLabel})
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Quick Jump Strip for Core Particles */}
        {subTab === "encyclopedia" && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-zinc-100 pt-3">
            <span className="mr-1 text-[11px] font-bold text-zinc-400">Nhảy nhanh:</span>
            {PARTICLE_ENTRIES.slice(0, 18).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => jumpToParticle(p.id)}
                className="font-jp rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-xs font-black text-zinc-800 transition-colors hover:border-zinc-900 hover:bg-zinc-900 hover:text-white"
              >
                {p.particle}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* VIEW 1: KHO TRỢ TỪ ĐA CẤP (PARTICLE-CENTRIC MULTI-LEVEL CARDS)    */}
      {/* ================================================================= */}
      {subTab === "encyclopedia" && (
        <div className="space-y-3.5">
          {filteredEntries.length === 0 ? (
            <div className="card-3d rounded-2xl p-8 text-center">
              <p className="text-sm font-bold text-zinc-700">
                Không tìm thấy trợ từ phù hợp với bộ lọc hiện tại.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedLevels([...ALL_LEVELS]);
                  setActiveCategory("all");
                  setOnlyCrossLevel(false);
                  setSearchQuery("");
                }}
                className="btn-3d-sky mt-3 px-4 py-1.5 text-xs"
              >
                Đặt lại bộ lọc
              </button>
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {filteredEntries.map(({ entry, matchingLevelUsages, otherLevelUsages }) => {
                const isExpanded = Boolean(expandedHiddenIds[entry.id]);
                const hiddenLevels = Array.from(new Set(otherLevelUsages.map((u) => u.level)));
                const visibleUsages = isExpanded
                  ? [...matchingLevelUsages, ...otherLevelUsages]
                  : matchingLevelUsages;

                return (
                  <article
                    key={entry.id}
                    id={`particle-card-${entry.id}`}
                    className="card-3d flex flex-col justify-between space-y-3.5 rounded-2xl p-4 sm:p-5"
                  >
                    <div className="space-y-3">
                      {/* Card Header */}
                      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-100 pb-3">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-jp rounded-xl bg-zinc-900 px-3 py-1 text-base font-black text-white shadow-sm">
                              {entry.particle}
                            </span>
                            <span className="font-mono text-xs font-bold text-zinc-400">
                              /{entry.reading}/
                            </span>
                            <span className="rounded-lg bg-zinc-100 px-2 py-0.5 text-[10.5px] font-bold text-zinc-600">
                              {getCategoryLabel(entry.category)}
                            </span>
                          </div>
                          <p className="text-xs font-semibold leading-relaxed text-zinc-600">
                            {entry.coreSummary}
                          </p>
                        </div>

                        {/* Individual Level Pills + Cross-Level Indicator */}
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          {entry.isCrossLevel && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-black text-amber-800">
                              <Layers className="h-2.5 w-2.5" />
                              Xuyên cấp
                            </span>
                          )}
                          {entry.levels.map((lv) => {
                            const active = selectedLevels.includes(lv);
                            return (
                              <span
                                key={lv}
                                className={`rounded border px-1.5 py-0.5 text-[10px] font-black ${
                                  active
                                    ? getLevelBadgeClass(lv)
                                    : "border-zinc-200 bg-zinc-50 text-zinc-400"
                                }`}
                              >
                                {lv}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      {/* Level-Tagged Usages */}
                      <div className="space-y-2.5">
                        {visibleUsages.map((usage) => {
                          const isOtherLevel = !selectedLevels.includes(usage.level);
                          return (
                            <div
                              key={usage.id}
                              className={`space-y-2 rounded-xl border p-3.5 ${
                                isOtherLevel
                                  ? "border-dashed border-amber-300 bg-amber-50/35"
                                  : "border-zinc-200/80 bg-white/95"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                      className={`rounded border px-1.5 py-0.5 text-[10px] font-black ${getLevelBadgeClass(usage.level)}`}
                                    >
                                      {usage.level}
                                    </span>
                                    {isOtherLevel && (
                                      <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-900">
                                        Mở rộng thêm
                                      </span>
                                    )}
                                    <h3 className="text-xs font-black text-zinc-900">
                                      {usage.title}
                                    </h3>
                                  </div>

                                  {usage.formula && (
                                    <p className="font-jp inline-block rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-900 ring-1 ring-sky-200/70">
                                      {usage.formula}
                                    </p>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  onClick={() =>
                                    speakJapanese(usage.exampleHira, { rate: speechRate })
                                  }
                                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 transition-colors hover:border-zinc-900 hover:text-zinc-950"
                                  title="Nghe câu ví dụ"
                                >
                                  <Volume2 className="h-3.5 w-3.5" />
                                </button>
                              </div>

                              <p className="text-[11.5px] leading-relaxed text-zinc-600">
                                {usage.explanation}
                              </p>

                              {usage.tip && (
                                <p className="rounded-lg bg-amber-50/90 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900">
                                  💡 {usage.tip}
                                </p>
                              )}

                              <div className="rounded-lg border border-zinc-100 bg-zinc-50/85 p-2.5">
                                <p className="font-jp text-sm font-black text-zinc-950">
                                  {usage.exampleJp}
                                </p>
                                {showKana && (
                                  <p className="font-jp mt-0.5 text-[11.5px] font-semibold text-sky-700">
                                    {usage.exampleHira}
                                  </p>
                                )}
                                <p className="mt-0.5 text-[11.5px] font-medium text-zinc-600">
                                  {usage.exampleVi}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Cross-Level Expand Footer when other levels are hidden */}
                    {otherLevelUsages.length > 0 && (
                      <button
                        type="button"
                        onClick={() => toggleExpandHidden(entry.id)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/80 px-3 py-2 text-[11.5px] font-bold text-zinc-700 transition-colors hover:border-zinc-900 hover:bg-zinc-100"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="h-3.5 w-3.5" />
                            Thu gọn {otherLevelUsages.length} cách dùng mở rộng ({hiddenLevels.join(", ")})
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3.5 w-3.5" />
                            Xem thêm {otherLevelUsages.length} cách dùng ở cấp khác ({hiddenLevels.join(", ")})
                          </>
                        )}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* VIEW 2: 13 CẶP / BỘ TRỢ TỪ CỰC DỄ NHẦM                            */}
      {/* ================================================================= */}
      {subTab === "compare" && (
        <section className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-xs font-bold text-zinc-600">
              Đang hiển thị{" "}
              <strong className="text-zinc-950">{filteredVsCards.length} / {PARTICLE_VS_CARDS.length}</strong>{" "}
              bộ trợ từ dễ nhầm kinh điển (tổng hợp đối chiếu học thuật & bẫy đề JLPT)
            </p>
          </div>

          <div className="grid gap-4">
            {filteredVsCards.map((card) => (
              <div key={card.id} className="card-3d space-y-3 rounded-2xl p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-jp text-base font-black text-zinc-950">{card.pair}</h3>
                  <div className="flex items-center gap-1">
                    {card.levels.map((lv) => (
                      <span
                        key={lv}
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-black ${getLevelBadgeClass(lv)}`}
                      >
                        {lv}
                      </span>
                    ))}
                  </div>
                </div>

                <p className="text-xs font-medium text-zinc-600">{card.summary}</p>

                <div className="rounded-xl border border-amber-200/90 bg-amber-50/85 px-3 py-2 text-xs font-bold text-amber-950">
                  ⚡ Mẹo nhớ nhanh: {card.quickRule}
                </div>

                <div
                  className={`grid gap-2.5 ${
                    card.sides.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2"
                  }`}
                >
                  {card.sides.map((side, idx) => (
                    <div
                      key={side.label}
                      className={`flex flex-col justify-between space-y-2 rounded-xl border p-3.5 ${
                        VS_SIDE_TONES[idx % VS_SIDE_TONES.length]
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-1.5">
                          <span className="font-jp text-xs font-black text-zinc-950">
                            {side.label}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              speakJapanese(side.exampleHira, { rate: speechRate })
                            }
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-zinc-200/80 bg-white text-zinc-600 hover:border-zinc-900"
                            title="Nghe ví dụ"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="text-[11.5px] leading-relaxed text-zinc-700">{side.rule}</p>
                      </div>

                      <div className="rounded-lg bg-white/85 p-2.5">
                        <p className="font-jp text-xs font-black text-zinc-950">
                          {side.exampleJp}
                        </p>
                        {showKana && (
                          <p className="font-jp mt-0.5 text-[11px] font-medium text-sky-700">
                            {side.exampleHira}
                          </p>
                        )}
                        <p className="mt-0.5 text-[11px] font-medium text-zinc-600">
                          {side.exampleVi}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* VIEW 3: BẢNG TRA NHANH THEO TỪNG CẤP N (CHEAT SHEET)              */}
      {/* ================================================================= */}
      {subTab === "matrix" && (
        <div className="space-y-4">
          {matrixByLevel.map(({ level, rows }) => (
            <section key={level} className="card-3d space-y-3 rounded-2xl p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-lg border px-2.5 py-0.5 text-xs font-black ${getLevelBadgeClass(level)}`}
                  >
                    {level}
                  </span>
                  <h3 className="text-sm font-black text-zinc-950">
                    Bảng tra nhanh Trợ từ cấp {level} ({rows.length} cách dùng)
                  </h3>
                </div>
                <span className="text-[11px] font-semibold text-zinc-500">
                  {LEVEL_SUBTITLES[level]}
                </span>
              </div>

              {rows.length === 0 ? (
                <p className="py-4 text-center text-xs font-semibold text-zinc-400">
                  Không có mục nào thuộc cấp {level} khớp với bộ lọc hiện tại.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-zinc-200/80 bg-white">
                  <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-200 bg-zinc-50/90 text-[11px] font-black uppercase text-zinc-500">
                        <th className="px-3 py-2.5">Trợ từ</th>
                        <th className="px-3 py-2.5">Chức năng & Công thức</th>
                        <th className="px-3 py-2.5">Ví dụ trọng tâm</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {rows.map(({ particle, reading, isCrossLevel, usage }) => (
                        <tr key={usage.id} className="hover:bg-zinc-50/70">
                          <td className="w-[150px] px-3 py-2.5 align-top">
                            <span className="font-jp inline-block rounded-lg bg-zinc-900 px-2.5 py-0.5 text-xs font-black text-white">
                              {particle}
                            </span>
                            <p className="mt-1 font-mono text-[10.5px] font-semibold text-zinc-400">
                              /{reading}/
                            </p>
                            {isCrossLevel && (
                              <span className="mt-1 inline-block rounded bg-amber-50 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-800">
                                Xuyên cấp
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 align-top">
                            <p className="font-bold text-zinc-900">{usage.title}</p>
                            {usage.formula && (
                              <p className="font-jp mt-1 inline-block rounded bg-sky-50 px-1.5 py-0.5 text-[10.5px] font-bold text-sky-900">
                                {usage.formula}
                              </p>
                            )}
                            <p className="mt-1 text-[11px] leading-relaxed text-zinc-600">
                              {usage.explanation}
                            </p>
                          </td>
                          <td className="w-[320px] px-3 py-2.5 align-top">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-jp font-bold text-zinc-900">
                                  {usage.exampleJp}
                                </p>
                                {showKana && (
                                  <p className="font-jp text-[10.5px] text-sky-700">
                                    {usage.exampleHira}
                                  </p>
                                )}
                                <p className="mt-0.5 text-[11px] text-zinc-600">
                                  {usage.exampleVi}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  speakJapanese(usage.exampleHira, { rate: speechRate })
                                }
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-900"
                                title="Nghe ví dụ"
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
