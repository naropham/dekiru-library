"use client";

import { useMemo, useState } from "react";
import {
  BookMarked,
  ChevronDown,
  ChevronUp,
  Layers,
  Scale,
  Search,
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

const SHORT_CATEGORY_LABELS: Record<ParticleCategoryId, string> = {
  case: "Chỉ cách",
  binding: "Nhấn mạnh",
  adverbial: "Mức độ",
  listing: "Liệt kê",
  conjunctive: "Nối mệnh đề",
  "sentence-end": "Cuối câu",
};

function getLevelBadgeClass(lv: JlptLevel): string {
  if (lv === "N5") return "border-[#CFE3D7] bg-[#F4FAF6] text-[#23533C]";
  if (lv === "N4") return "border-[#CBDCEB] bg-[#F2F7FB] text-[#1F4B73]";
  if (lv === "N3") return "border-[#E6DAC4] bg-[#FBF6EC] text-[#6B5437]";
  return "border-[#ECD0D1] bg-[#FDF5F5] text-[#9E2E31]";
}

function getLevelActivePillClass(lv: JlptLevel): string {
  if (lv === "N5") return "border-[#2F6B4F] bg-[#F4FAF6] text-[#1D4632]";
  if (lv === "N4") return "border-[#1F4B73] bg-[#F2F7FB] text-[#1F4B73]";
  if (lv === "N3") return "border-[#6B5437] bg-[#FBF6EC] text-[#6B5437]";
  return "border-[#B83B3E] bg-[#FDF5F5] text-[#9E2E31]";
}

function getLevelDotColor(lv: JlptLevel): string {
  if (lv === "N5") return "#2F6B4F";
  if (lv === "N4") return "#1F4B73";
  if (lv === "N3") return "#6B5437";
  return "#B83B3E";
}

function getCategoryLabel(catId: ParticleCategoryId): string {
  const found = PARTICLE_CATEGORIES.find((c) => c.id === catId);
  return found ? `${found.label} (${found.jpLabel})` : catId;
}

const VS_SIDE_TONES = [
  "border-[#CFE3D7] bg-[#F4FAF6]/65",
  "border-[#CBDCEB] bg-[#F2F7FB]/65",
  "border-[#E6DAC4] bg-[#FBF6EC]/65",
  "border-[#ECD0D1] bg-[#FDF5F5]/65",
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
      {/* COMPACT MINIMALIST TOOLBAR: LEVELS + SUB-VIEWS + FILTERS          */}
      {/* ================================================================= */}
      <div className="overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FFFEFB]">
        {/* Row 1: Inline Level Toggles + Sub-view Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#EFEAE0] bg-[#FAF7F0] px-4 py-2.5">
          {/* Compact Inline JLPT Level Filter Strip */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={toggleAllLevels}
              title="Bật / tắt nhanh cả 4 cấp độ JLPT"
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                isAllLevelsSelected
                  ? "border-[#1C1917] bg-[#1C1917] text-white"
                  : "border-[#DDD6C8] bg-white text-stone-600 hover:border-stone-500 hover:text-stone-900"
              }`}
            >
              <span>Tất cả</span>
              <span
                className={`font-mono text-[10.5px] ${
                  isAllLevelsSelected ? "text-stone-300" : "text-stone-400"
                }`}
              >
                {totalUsagesCount}
              </span>
            </button>

            <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-[#E5DFD3]" />

            {ALL_LEVELS.map((lv) => {
              const checked = selectedLevels.includes(lv);
              return (
                <button
                  key={lv}
                  type="button"
                  onClick={() => toggleLevel(lv)}
                  title={`${lv} — ${LEVEL_SUBTITLES[lv]} (${usageCountByLevel[lv]} cách dùng)`}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    checked
                      ? getLevelActivePillClass(lv)
                      : "border-[#E5DFD3] bg-white text-stone-400 hover:border-stone-400 hover:text-stone-700"
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full transition-opacity"
                    style={{
                      backgroundColor: getLevelDotColor(lv),
                      opacity: checked ? 1 : 0.3,
                    }}
                  />
                  <span>{lv}</span>
                  <span className="font-mono text-[10.5px] opacity-70">
                    {usageCountByLevel[lv]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Sub-view Switcher */}
          <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#E5DFD3] bg-[#F3EEE4] p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setSubTab("encyclopedia")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors ${
                subTab === "encyclopedia"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <BookMarked className="h-3.5 w-3.5" />
              Kho trợ từ
            </button>
            <button
              type="button"
              onClick={() => setSubTab("compare")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors ${
                subTab === "compare"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <Scale className="h-3.5 w-3.5" />
              13 Cặp dễ nhầm
            </button>
            <button
              type="button"
              onClick={() => setSubTab("matrix")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors ${
                subTab === "matrix"
                  ? "bg-white text-stone-900 shadow-sm"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              Bảng tra theo N
            </button>
          </div>
        </div>

        {/* Row 2: Single-Line Search + Compact Category Pills + Quick Toggle */}
        <div className="space-y-2.5 px-4 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-52 sm:w-60">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm trợ từ (に, で, noni...)"
                  className="w-full rounded-md border border-[#DDD6C8] bg-white py-1 pl-8 pr-7 text-xs font-medium text-stone-800 outline-none transition-colors placeholder:text-stone-400 focus:border-[#1C1917]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                    aria-label="Xóa tìm kiếm"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {subTab !== "compare" && (
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveCategory("all")}
                    className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                      activeCategory === "all"
                        ? "border-[#1C1917] bg-[#1C1917] text-white"
                        : "border-[#E5DFD3] bg-white text-stone-600 hover:border-stone-400 hover:text-stone-900"
                    }`}
                  >
                    Tất cả
                  </button>
                  {PARTICLE_CATEGORIES.map((cat) => {
                    const active = activeCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCategory(cat.id)}
                        title={`${cat.label} (${cat.jpLabel}) — ${cat.shortDesc}`}
                        className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                          active
                            ? "border-[#1C1917] bg-[#1C1917] text-white"
                            : "border-[#E5DFD3] bg-white text-stone-600 hover:border-stone-400 hover:text-stone-900"
                        }`}
                      >
                        {SHORT_CATEGORY_LABELS[cat.id]}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {subTab === "encyclopedia" && (
              <button
                type="button"
                onClick={() => setOnlyCrossLevel((v) => !v)}
                title="Chỉ hiển thị các trợ từ xuất hiện ở nhiều cấp JLPT"
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  onlyCrossLevel
                    ? "border-[#6B5437] bg-[#FBF6EC] text-[#6B5437]"
                    : "border-[#DDD6C8] bg-white text-stone-600 hover:border-stone-500 hover:text-stone-900"
                }`}
              >
                <Layers className="h-3 w-3 text-[#A8824B]" />
                Xuyên cấp
              </button>
            )}

            {subTab === "compare" && (
              <button
                type="button"
                onClick={() => setShowAllCompare((v) => !v)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                  showAllCompare
                    ? "border-[#1C1917] bg-[#1C1917] text-white"
                    : "border-[#DDD6C8] bg-white text-stone-600 hover:border-stone-500 hover:text-stone-900"
                }`}
              >
                <Scale className="h-3 w-3" />
                {showAllCompare ? "Đang hiện đủ 13 cặp" : "Hiện đủ 13 cặp"}
              </button>
            )}
          </div>

          {/* Row 3: Slim Quick Jump Strip for Core Particles */}
          {subTab === "encyclopedia" && (
            <div className="flex items-center gap-1 overflow-x-auto border-t border-[#EFEAE0] pt-2">
              <span className="mr-1 shrink-0 text-[11px] font-medium text-stone-400">
                Nhảy nhanh:
              </span>
              {PARTICLE_ENTRIES.slice(0, 18).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => jumpToParticle(p.id)}
                  className="font-jp shrink-0 rounded border border-[#E5DFD3] bg-[#FAF7F0] px-2 py-0.5 text-xs font-semibold text-stone-700 transition-colors hover:border-[#1C1917] hover:bg-[#1C1917] hover:text-white"
                >
                  {p.particle}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ================================================================= */}
      {/* VIEW 1: KHO TRỢ TỪ ĐA CẤP (PARTICLE-CENTRIC MULTI-LEVEL CARDS)    */}
      {/* ================================================================= */}
      {subTab === "encyclopedia" && (
        <div className="space-y-3.5">
          {filteredEntries.length === 0 ? (
            <div className="rounded-xl border border-[#E5DFD3] bg-[#FFFEFB] p-8 text-center">
              <p className="text-sm font-semibold text-stone-700">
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
                className="btn-3d-torii mt-3 px-4 py-1.5 text-xs"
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
                    className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FFFEFB]"
                  >
                    <div>
                      {/* Card Header Band */}
                      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#EFEAE0] bg-[#FAF7F0] px-4 py-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-jp rounded-lg bg-[#1C1917] px-2.5 py-0.5 text-sm font-bold text-white">
                              {entry.particle}
                            </span>
                            <span className="font-mono text-xs font-semibold text-stone-400">
                              /{entry.reading}/
                            </span>
                            {activeCategory === "all" && (
                              <span className="rounded border border-[#E5DFD3] bg-white px-2 py-0.5 text-[10.5px] font-semibold text-stone-600">
                                {getCategoryLabel(entry.category)}
                              </span>
                            )}
                          </div>
                          <p className="text-xs leading-relaxed text-stone-600">
                            {entry.coreSummary}
                          </p>
                        </div>

                        {/* Individual Level Pills + Cross-Level Indicator */}
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          {entry.isCrossLevel && (
                            <span className="inline-flex items-center gap-1 rounded border border-[#E6DAC4] bg-[#FBF6EC] px-1.5 py-0.5 text-[10px] font-semibold text-[#6B5437]">
                              <Layers className="h-2.5 w-2.5" />
                              Xuyên cấp
                            </span>
                          )}
                          {entry.levels.map((lv) => {
                            const active = selectedLevels.includes(lv);
                            return (
                              <span
                                key={lv}
                                className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                                  active
                                    ? getLevelBadgeClass(lv)
                                    : "border-[#E5DFD3] bg-white text-stone-400"
                                }`}
                              >
                                {lv}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      {/* Ruled Level-Tagged Usages */}
                      <div className="divide-y divide-[#EFEAE0]">
                        {visibleUsages.map((usage) => {
                          const isOtherLevel = !selectedLevels.includes(usage.level);
                          return (
                            <div
                              key={usage.id}
                              className={`space-y-2 px-4 py-3 ${
                                isOtherLevel ? "bg-[#FBF6EC]/50" : "bg-[#FFFEFB]"
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                      className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${getLevelBadgeClass(usage.level)}`}
                                    >
                                      {usage.level}
                                    </span>
                                    {isOtherLevel && (
                                      <span className="rounded border border-[#E6DAC4] bg-[#FBF6EC] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#6B5437]">
                                        Mở rộng thêm
                                      </span>
                                    )}
                                    <h3 className="text-xs font-bold text-stone-900">
                                      {usage.title}
                                    </h3>
                                  </div>

                                  {usage.formula && (
                                    <p className="font-jp inline-block rounded border border-[#CBDCEB] bg-[#F2F7FB] px-2 py-0.5 text-[11px] font-semibold text-[#1F4B73]">
                                      {usage.formula}
                                    </p>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  onClick={() =>
                                    speakJapanese(usage.exampleHira, { rate: speechRate })
                                  }
                                  className="shrink-0 rounded-md p-1.5 text-stone-400 transition-colors hover:bg-[#EFEAE0] hover:text-stone-900"
                                  title="Nghe câu ví dụ"
                                >
                                  <Volume2 className="h-3.5 w-3.5" />
                                </button>
                              </div>

                              <p className="text-[11.5px] leading-relaxed text-stone-600">
                                {usage.explanation}
                              </p>

                              {usage.tip && (
                                <p className="rounded-md border border-[#E6DAC4] bg-[#FBF6EC] px-2.5 py-1.5 text-[11px] font-medium text-[#6B5437]">
                                  <strong className="font-semibold">Lưu ý:</strong> {usage.tip}
                                </p>
                              )}

                              <div className="rounded-lg border border-[#EFEAE0] bg-[#FAF7F0] px-3 py-2">
                                <p className="font-jp text-[13px] font-bold text-stone-900">
                                  {usage.exampleJp}
                                </p>
                                {showKana && (
                                  <p className="font-jp mt-0.5 text-[11px] font-medium text-stone-500">
                                    {usage.exampleHira}
                                  </p>
                                )}
                                <p className="mt-0.5 text-[11.5px] text-stone-600">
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
                        className="flex w-full items-center justify-center gap-1.5 border-t border-[#EFEAE0] bg-[#FAF7F0] px-3 py-2 text-[11.5px] font-semibold text-stone-700 transition-colors hover:bg-[#F3EEE4] hover:text-stone-950"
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
            <p className="text-xs font-medium text-stone-600">
              Đang hiển thị{" "}
              <strong className="font-bold text-stone-900">
                {filteredVsCards.length} / {PARTICLE_VS_CARDS.length}
              </strong>{" "}
              bộ trợ từ dễ nhầm kinh điển (tổng hợp đối chiếu học thuật & bẫy đề JLPT)
            </p>
          </div>

          {filteredVsCards.length === 0 ? (
            <div className="rounded-xl border border-[#E5DFD3] bg-[#FFFEFB] p-8 text-center">
              <p className="text-sm font-semibold text-stone-700">
                Không tìm thấy cặp trợ từ phù hợp với bộ lọc hiện tại.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedLevels([...ALL_LEVELS]);
                  setShowAllCompare(true);
                  setSearchQuery("");
                }}
                className="btn-3d-torii mt-3 px-4 py-1.5 text-xs"
              >
                Đặt lại bộ lọc
              </button>
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredVsCards.map((card, cardIdx) => (
                <div
                  key={card.id}
                  className="overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FFFEFB]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEAE0] bg-[#FAF7F0] px-4 py-3 sm:px-5">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-bold text-[#B83B3E]">
                        {String(cardIdx + 1).padStart(2, "0")}
                      </span>
                      <h3 className="font-jp text-sm font-bold text-stone-900 sm:text-base">
                        {card.pair}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1">
                      {card.levels.map((lv) => (
                        <span
                          key={lv}
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${getLevelBadgeClass(lv)}`}
                        >
                          {lv}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3 p-4 sm:p-5">
                    <p className="text-xs text-stone-600">{card.summary}</p>

                    <div className="rounded-lg border border-[#E6DAC4] bg-[#FBF6EC] px-3 py-2 text-xs font-medium text-[#6B5437]">
                      <strong className="font-bold">Mẹo nhớ nhanh:</strong> {card.quickRule}
                    </div>

                    <div
                      className={`grid gap-2.5 ${
                        card.sides.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2"
                      }`}
                    >
                      {card.sides.map((side, idx) => (
                        <div
                          key={side.label}
                          className={`flex flex-col justify-between space-y-2 rounded-lg border p-3.5 ${
                            VS_SIDE_TONES[idx % VS_SIDE_TONES.length]
                          }`}
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-start justify-between gap-1.5">
                              <span className="font-jp text-xs font-bold text-stone-900">
                                {side.label}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  speakJapanese(side.exampleHira, { rate: speechRate })
                                }
                                className="shrink-0 rounded-md p-1 text-stone-500 transition-colors hover:bg-white/80 hover:text-stone-900"
                                title="Nghe ví dụ"
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <p className="text-[11.5px] leading-relaxed text-stone-700">
                              {side.rule}
                            </p>
                          </div>

                          <div className="rounded-md border border-[#EFEAE0] bg-[#FFFEFB] p-2.5">
                            <p className="font-jp text-xs font-bold text-stone-900">
                              {side.exampleJp}
                            </p>
                            {showKana && (
                              <p className="font-jp mt-0.5 text-[11px] text-stone-500">
                                {side.exampleHira}
                              </p>
                            )}
                            <p className="mt-0.5 text-[11px] text-stone-600">{side.exampleVi}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ================================================================= */}
      {/* VIEW 3: BẢNG TRA NHANH THEO TỪNG CẤP N (CHEAT SHEET)              */}
      {/* ================================================================= */}
      {subTab === "matrix" && (
        <div className="space-y-4">
          {matrixByLevel.map(({ level, rows }) => (
            <section
              key={level}
              className="overflow-hidden rounded-xl border border-[#E5DFD3] bg-[#FFFEFB]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEAE0] bg-[#FAF7F0] px-4 py-3 sm:px-5">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded border px-2 py-0.5 text-xs font-bold ${getLevelBadgeClass(level)}`}
                  >
                    {level}
                  </span>
                  <h3 className="text-sm font-bold text-stone-900">
                    Bảng tra nhanh Trợ từ cấp {level} ({rows.length} cách dùng)
                  </h3>
                </div>
                <span className="text-[11px] font-medium text-stone-500">
                  {LEVEL_SUBTITLES[level]}
                </span>
              </div>

              {rows.length === 0 ? (
                <p className="py-6 text-center text-xs font-medium text-stone-400">
                  Không có mục nào thuộc cấp {level} khớp với bộ lọc hiện tại.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#EFEAE0] bg-[#FAF7F0]/60 text-[10.5px] font-semibold uppercase tracking-wider text-stone-500">
                        <th className="px-4 py-2.5">Trợ từ</th>
                        <th className="px-4 py-2.5">Chức năng & Công thức</th>
                        <th className="px-4 py-2.5">Ví dụ trọng tâm</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEAE0]">
                      {rows.map(({ particle, reading, isCrossLevel, usage }) => (
                        <tr key={usage.id} className="transition-colors hover:bg-[#FAF7F0]">
                          <td className="w-[150px] px-4 py-2.5 align-top">
                            <span className="font-jp inline-block rounded-md bg-[#1C1917] px-2 py-0.5 text-xs font-bold text-white">
                              {particle}
                            </span>
                            <p className="mt-1 font-mono text-[10.5px] text-stone-400">
                              /{reading}/
                            </p>
                            {isCrossLevel && (
                              <span className="mt-1 inline-block rounded border border-[#E6DAC4] bg-[#FBF6EC] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#6B5437]">
                                Xuyên cấp
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5 align-top">
                            <p className="font-semibold text-stone-900">{usage.title}</p>
                            {usage.formula && (
                              <p className="font-jp mt-1 inline-block rounded border border-[#CBDCEB] bg-[#F2F7FB] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#1F4B73]">
                                {usage.formula}
                              </p>
                            )}
                            <p className="mt-1 text-[11px] leading-relaxed text-stone-600">
                              {usage.explanation}
                            </p>
                          </td>
                          <td className="w-[330px] px-4 py-2.5 align-top">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-jp font-semibold text-stone-900">
                                  {usage.exampleJp}
                                </p>
                                {showKana && (
                                  <p className="font-jp mt-0.5 text-[10.5px] text-stone-400">
                                    {usage.exampleHira}
                                  </p>
                                )}
                                <p className="mt-0.5 text-[11px] text-stone-600">
                                  {usage.exampleVi}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  speakJapanese(usage.exampleHira, { rate: speechRate })
                                }
                                className="shrink-0 rounded-md p-1.5 text-stone-400 transition-colors hover:bg-[#EFEAE0] hover:text-stone-900"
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
