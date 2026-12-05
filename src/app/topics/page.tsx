"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  Compass,
  Eye,
  EyeOff,
  ListChecks,
  Search,
  Sparkles,
  Volume2,
} from "lucide-react";
import type { JlptLevel } from "@/data/conjugation";
import { TOPIC_METAS, type TopicId } from "@/data/topics/types";
import {
  PARTICLE_ENTRIES,
  PARTICLE_QUIZ_BANK,
  PARTICLE_VS_CARDS,
} from "@/data/topics/particlesData";
import {
  TRANSITIVITY_PAIRS,
  TRANSITIVITY_QUIZ_BANK,
} from "@/data/topics/transitivityData";
import { KEIGO_ENTRIES, KEIGO_QUIZ_BANK } from "@/data/topics/keigoData";
import { CONFUSABLE_ITEMS, CONFUSABLE_QUIZ_BANK } from "@/data/topics/confusablesData";
import { TopicQuizRunner } from "@/components/study/TopicQuizRunner";
import { speakJapanese } from "@/lib/speech";
import { useApp } from "@/context/AppContext";

const ALL_LEVELS: JlptLevel[] = ["N5", "N4", "N3", "N2"];

function getLevelBadgeClass(lv: JlptLevel): string {
  if (lv === "N5") return "border-emerald-200 bg-emerald-100 text-emerald-800";
  if (lv === "N4") return "border-sky-200 bg-sky-100 text-sky-800";
  if (lv === "N3") return "border-violet-200 bg-violet-100 text-violet-800";
  return "border-rose-200 bg-rose-100 text-rose-800";
}

export default function TopicsPage() {
  const { speechRate } = useApp();
  const [activeTopic, setActiveTopic] = useState<TopicId>("particles");
  const [mode, setMode] = useState<"guide" | "quiz">("guide");
  const [selectedLevels, setSelectedLevels] = useState<JlptLevel[]>([...ALL_LEVELS]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showKana, setShowKana] = useState(true);
  const [confusableCategory, setConfusableCategory] = useState<"all" | "grammar" | "adverb">("all");

  const activeMeta = useMemo(
    () => TOPIC_METAS.find((t) => t.id === activeTopic) ?? TOPIC_METAS[0],
    [activeTopic]
  );

  const handleChangeTopic = (nextId: TopicId) => {
    setActiveTopic(nextId);
    setSearchQuery("");
    const meta = TOPIC_METAS.find((t) => t.id === nextId);
    if (meta) {
      setSelectedLevels((prev) => {
        const valid = prev.filter((lv) => meta.supportedLevels.includes(lv));
        return valid.length > 0 ? valid : [...meta.supportedLevels];
      });
    }
  };

  const toggleLevel = (lv: JlptLevel) => {
    if (!activeMeta.supportedLevels.includes(lv)) return;
    const exists = selectedLevels.includes(lv);
    if (exists && selectedLevels.length === 1) return;
    const next = exists
      ? selectedLevels.filter((x) => x !== lv)
      : [...selectedLevels, lv].sort((a, b) => ALL_LEVELS.indexOf(a) - ALL_LEVELS.indexOf(b));
    setSelectedLevels(next);
  };

  const normQuery = searchQuery.trim().toLowerCase();

  const filteredParticles = useMemo(
    () =>
      PARTICLE_ENTRIES.filter((item) => {
        if (!selectedLevels.includes(item.level)) return false;
        if (!normQuery) return true;
        return (
          item.particle.toLowerCase().includes(normQuery) ||
          item.reading.toLowerCase().includes(normQuery) ||
          item.roleTitle.toLowerCase().includes(normQuery) ||
          item.usage.toLowerCase().includes(normQuery)
        );
      }),
    [selectedLevels, normQuery]
  );

  const filteredParticleVs = useMemo(
    () => PARTICLE_VS_CARDS.filter((c) => selectedLevels.includes(c.level)),
    [selectedLevels]
  );

  const filteredTransitivity = useMemo(
    () =>
      TRANSITIVITY_PAIRS.filter((pair) => {
        if (!selectedLevels.includes(pair.level)) return false;
        if (!normQuery) return true;
        return (
          pair.meaningVi.toLowerCase().includes(normQuery) ||
          pair.intransitive.jp.includes(normQuery) ||
          pair.intransitive.hira.includes(normQuery) ||
          pair.transitive.jp.includes(normQuery) ||
          pair.transitive.hira.includes(normQuery) ||
          pair.ruleGroup.toLowerCase().includes(normQuery)
        );
      }),
    [selectedLevels, normQuery]
  );

  const filteredKeigo = useMemo(
    () =>
      KEIGO_ENTRIES.filter((row) => {
        if (!selectedLevels.includes(row.level)) return false;
        if (!normQuery) return true;
        return (
          row.meaningVi.toLowerCase().includes(normQuery) ||
          row.plainJp.includes(normQuery) ||
          row.sonkeigoJp.includes(normQuery) ||
          row.kenjougoJp.includes(normQuery)
        );
      }),
    [selectedLevels, normQuery]
  );

  const filteredConfusables = useMemo(
    () =>
      CONFUSABLE_ITEMS.filter((item) => {
        if (!selectedLevels.includes(item.level)) return false;
        if (confusableCategory !== "all" && item.category !== confusableCategory) return false;
        if (!normQuery) return true;
        return (
          item.title.toLowerCase().includes(normQuery) ||
          item.summary.toLowerCase().includes(normQuery) ||
          item.points.some(
            (p) =>
              p.label.toLowerCase().includes(normQuery) ||
              p.nuance.toLowerCase().includes(normQuery)
          )
        );
      }),
    [selectedLevels, confusableCategory, normQuery]
  );

  const currentQuizBank = useMemo(() => {
    if (activeTopic === "particles") return PARTICLE_QUIZ_BANK;
    if (activeTopic === "transitivity") return TRANSITIVITY_QUIZ_BANK;
    if (activeTopic === "keigo") return KEIGO_QUIZ_BANK;
    return CONFUSABLE_QUIZ_BANK;
  }, [activeTopic]);

  return (
    <div className="space-y-4">
      {/* Sticky Compact Chuyên đề Header + 4 Pillar Tabs */}
      <div className="sticky top-[58px] z-30 space-y-2 pb-1">
        <div className="card-3d flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-black text-zinc-900">
              <Compass className="h-4 w-4 text-emerald-600" />
              Chuyên đề trọng tâm
            </span>

            {/* Mode Switcher */}
            <div className="flex items-center gap-1 rounded-lg border border-zinc-200/80 bg-zinc-100/70 p-0.5">
              <button
                type="button"
                onClick={() => setMode("guide")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold transition-all ${
                  mode === "guide"
                    ? "bg-zinc-900 text-white shadow-sm"
                    : "text-zinc-600 hover:text-zinc-950"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" /> Bảng tổng hợp & Tra cứu
              </button>
              <button
                type="button"
                onClick={() => setMode("quiz")}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold transition-all ${
                  mode === "quiz"
                    ? "bg-sky-600 text-white shadow-sm"
                    : "text-zinc-600 hover:text-zinc-950"
                }`}
              >
                <ListChecks className="h-3.5 w-3.5" /> Trắc nghiệm ({currentQuizBank.length} câu)
              </button>
            </div>
          </div>

          {mode === "guide" && (
            <button
              type="button"
              onClick={() => setShowKana((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-bold text-zinc-700 hover:border-zinc-900"
            >
              {showKana ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showKana ? "Ẩn Hiragana" : "Hiện Hiragana"}
            </button>
          )}
        </div>

        {/* 4 Pillar Selector Bar */}
        <div className="card-3d grid grid-cols-2 gap-1.5 rounded-xl p-1.5 lg:grid-cols-4">
          {TOPIC_METAS.map((topic) => {
            const active = topic.id === activeTopic;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => handleChangeTopic(topic.id)}
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-all ${
                  active
                    ? "border-zinc-900 bg-zinc-900 text-white shadow-sm"
                    : "border-transparent bg-white/75 text-zinc-700 hover:border-zinc-300 hover:bg-white"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`font-mono text-[10px] font-bold ${
                        active ? "text-amber-300" : "text-zinc-400"
                      }`}
                    >
                      {topic.order}
                    </span>
                    <span className="truncate text-xs font-black sm:text-[13px]">
                      {topic.label}
                    </span>
                  </div>
                  <p
                    className={`font-jp mt-0.5 truncate text-[10.5px] font-medium ${
                      active ? "text-zinc-300" : "text-zinc-400"
                    }`}
                  >
                    {topic.jpLabel} • {topic.shortDesc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* MODE 1: INTERACTIVE QUIZ FOR ACTIVE TOPIC */}
      {mode === "quiz" ? (
        <TopicQuizRunner
          key={activeTopic}
          topicId={activeTopic}
          topicLabel={activeMeta.label}
          supportedLevels={activeMeta.supportedLevels}
          bank={currentQuizBank}
        />
      ) : (
        /* MODE 2: REFERENCE & STUDY GUIDE */
        <div className="space-y-4">
          {/* Shared Multi-Select Level & Search Filter Bar */}
          <div className="card-3d flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-bold text-zinc-500">Cấp độ (chọn nhiều):</span>
              {ALL_LEVELS.map((lv) => {
                const supported = activeMeta.supportedLevels.includes(lv);
                const checked = supported && selectedLevels.includes(lv);
                return (
                  <button
                    key={lv}
                    type="button"
                    disabled={!supported}
                    onClick={() => toggleLevel(lv)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition-all ${
                      !supported
                        ? "cursor-not-allowed border-dashed border-zinc-200 bg-zinc-50 text-zinc-300"
                        : checked
                          ? "border-zinc-900 bg-zinc-900 text-white"
                          : "border-zinc-200 bg-white text-zinc-600 hover:border-zinc-400"
                    }`}
                  >
                    {checked && <Check className="h-3 w-3 stroke-[3] text-emerald-400" />}
                    {lv}
                  </button>
                );
              })}
            </div>

            <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Tìm nhanh trong ${activeMeta.label}...`}
                className="w-full rounded-xl border border-zinc-200 bg-white py-1.5 pl-8 pr-3 text-xs font-semibold text-zinc-800 outline-none focus:border-zinc-900"
              />
            </div>
          </div>

          {/* ===================================================== */}
          {/* PILLAR 1: TRỢ TỪ (PARTICLES)                          */}
          {/* ===================================================== */}
          {activeTopic === "particles" && (
            <div className="space-y-5">
              <section className="card-3d space-y-3.5 rounded-2xl p-5">
                <div className="flex items-center gap-2.5">
                  <span className="sera-aurora-text font-mono text-xs font-extrabold">01</span>
                  <h2 className="sera-aurora-text text-sm font-black">
                    Hệ thống trợ từ cốt lõi ({filteredParticles.length} mục)
                  </h2>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  {filteredParticles.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between space-y-2.5 rounded-xl border border-zinc-200/80 bg-white/90 p-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-jp rounded-lg bg-zinc-900 px-2.5 py-0.5 text-sm font-black text-white">
                              {item.particle}
                            </span>
                            <span className="text-xs font-bold text-zinc-400">
                              ({item.reading})
                            </span>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-black ${getLevelBadgeClass(item.level)}`}
                            >
                              {item.level}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              speakJapanese(item.exampleHira, { rate: speechRate })
                            }
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-900"
                            title="Nghe ví dụ"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <p className="text-xs font-black text-zinc-900">{item.roleTitle}</p>
                        <p className="text-xs leading-relaxed text-zinc-600">{item.usage}</p>
                        {item.tip && (
                          <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900">
                            💡 {item.tip}
                          </p>
                        )}
                      </div>

                      <div className="rounded-lg border border-zinc-100 bg-zinc-50/80 p-2.5">
                        <p className="font-jp text-sm font-black text-zinc-900">
                          {item.exampleJp}
                        </p>
                        {showKana && (
                          <p className="font-jp mt-0.5 text-[11.5px] font-semibold text-sky-700">
                            {item.exampleHira}
                          </p>
                        )}
                        <p className="mt-0.5 text-xs font-medium text-zinc-600">
                          {item.exampleVi}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {filteredParticleVs.length > 0 && (
                <section className="card-3d space-y-3.5 rounded-2xl p-5">
                  <div className="flex items-center gap-2.5">
                    <span className="sera-aurora-text font-mono text-xs font-extrabold">02</span>
                    <h2 className="sera-aurora-text text-sm font-black">
                      Đấu cặp trợ từ cực dễ nhầm ({filteredParticleVs.length} cặp)
                    </h2>
                  </div>

                  <div className="grid gap-3 lg:grid-cols-2">
                    {filteredParticleVs.map((card) => (
                      <div
                        key={card.id}
                        className="space-y-3 rounded-xl border border-zinc-200/80 bg-white/95 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-jp text-sm font-black text-zinc-950">
                            {card.pair}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-black ${getLevelBadgeClass(card.level)}`}
                          >
                            {card.level}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-zinc-500">{card.summary}</p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {[
                            { side: card.left, tone: "border-emerald-200 bg-emerald-50/50" },
                            { side: card.right, tone: "border-sky-200 bg-sky-50/50" },
                          ].map(({ side, tone }) => (
                            <div
                              key={side.label}
                              className={`space-y-1.5 rounded-xl border p-3 ${tone}`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[11.5px] font-black text-zinc-900">
                                  {side.label}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    speakJapanese(side.exampleHira, { rate: speechRate })
                                  }
                                  className="rounded p-1 text-zinc-600 hover:bg-white"
                                >
                                  <Volume2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <p className="text-[11px] leading-relaxed text-zinc-600">
                                {side.rule}
                              </p>
                              <p className="font-jp text-xs font-black text-zinc-900">
                                {side.exampleJp}
                              </p>
                              {showKana && (
                                <p className="font-jp text-[10.5px] font-medium text-sky-700">
                                  {side.exampleHira}
                                </p>
                              )}
                              <p className="text-[11px] font-medium text-zinc-600">
                                {side.exampleVi}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ===================================================== */}
          {/* PILLAR 2: TỰ ĐỘNG TỪ & THA ĐỘNG TỪ                    */}
          {/* ===================================================== */}
          {activeTopic === "transitivity" && (
            <section className="card-3d space-y-4 rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="sera-aurora-text font-mono text-xs font-extrabold">01</span>
                  <h2 className="sera-aurora-text text-sm font-black">
                    Bảng ghép cặp Tự động từ & Tha động từ ({filteredTransitivity.length} cặp)
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-900 ring-1 ring-amber-200">
                  <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                  Mẹo vàng: N が + Tự động từ (tự diễn ra) • N を + Tha động từ (người tác động)
                </span>
              </div>

              <div className="grid gap-3 lg:grid-cols-2">
                {filteredTransitivity.map((pair) => (
                  <div
                    key={pair.id}
                    className="space-y-2.5 rounded-xl border border-zinc-200/80 bg-white/95 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-black ${getLevelBadgeClass(pair.level)}`}
                        >
                          {pair.level}
                        </span>
                        <span className="text-xs font-black text-zinc-900">{pair.meaningVi}</span>
                      </div>
                      <span className="rounded bg-zinc-100 px-2 py-0.5 text-[10.5px] font-bold text-zinc-600">
                        {pair.ruleGroup}
                      </span>
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2">
                      <div className="space-y-1 rounded-xl border border-emerald-200/90 bg-emerald-50/45 p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase text-emerald-700">
                            Tự động từ (が)
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              speakJapanese(pair.intransitive.exampleHira, { rate: speechRate })
                            }
                            className="rounded p-1 text-emerald-700 hover:bg-white"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="font-jp text-base font-black text-zinc-950">
                          {pair.intransitive.jp}{" "}
                          {showKana && pair.intransitive.jp !== pair.intransitive.hira && (
                            <span className="text-xs font-semibold text-emerald-700">
                              ({pair.intransitive.hira})
                            </span>
                          )}
                        </p>
                        <p className="font-jp text-xs font-bold text-zinc-800">
                          {pair.intransitive.exampleJp}
                        </p>
                        <p className="text-[11px] font-medium text-zinc-600">
                          {pair.intransitive.exampleVi}
                        </p>
                      </div>

                      <div className="space-y-1 rounded-xl border border-sky-200/90 bg-sky-50/45 p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase text-sky-700">
                            Tha động từ (を)
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              speakJapanese(pair.transitive.exampleHira, { rate: speechRate })
                            }
                            className="rounded p-1 text-sky-700 hover:bg-white"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="font-jp text-base font-black text-zinc-950">
                          {pair.transitive.jp}{" "}
                          {showKana && pair.transitive.jp !== pair.transitive.hira && (
                            <span className="text-xs font-semibold text-sky-700">
                              ({pair.transitive.hira})
                            </span>
                          )}
                        </p>
                        <p className="font-jp text-xs font-bold text-zinc-800">
                          {pair.transitive.exampleJp}
                        </p>
                        <p className="text-[11px] font-medium text-zinc-600">
                          {pair.transitive.exampleVi}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ===================================================== */}
          {/* PILLAR 3: KÍNH NGỮ (KEIGO)                            */}
          {/* ===================================================== */}
          {activeTopic === "keigo" && (
            <section className="card-3d space-y-4 rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="sera-aurora-text font-mono text-xs font-extrabold">01</span>
                  <h2 className="sera-aurora-text text-sm font-black">
                    Bảng quy đổi Kính ngữ 3 cột ({filteredKeigo.length} động từ trọng yếu)
                  </h2>
                </div>
                <span className="rounded-lg bg-violet-50 px-3 py-1 text-[11px] font-bold text-violet-900 ring-1 ring-violet-200">
                  Tôn kính ngữ = Nâng hành động người trên • Khiêm nhường ngữ = Hạ hành động bản thân
                </span>
              </div>

              <div className="overflow-x-auto rounded-xl border border-zinc-200/80 bg-white">
                <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50/90 text-[11px] font-black uppercase text-zinc-500">
                      <th className="px-3.5 py-2.5">Cấp / Nghĩa</th>
                      <th className="px-3.5 py-2.5">Động từ thường</th>
                      <th className="px-3.5 py-2.5 text-violet-700">Tôn kính ngữ (尊敬語)</th>
                      <th className="px-3.5 py-2.5 text-emerald-700">Khiêm nhường ngữ (謙譲語)</th>
                      <th className="px-3.5 py-2.5">Ví dụ thực tế</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {filteredKeigo.map((row) => (
                      <tr key={row.id} className="hover:bg-zinc-50/70">
                        <td className="px-3.5 py-3 align-top">
                          <span
                            className={`rounded border px-1.5 py-0.5 text-[10px] font-black ${getLevelBadgeClass(row.level)}`}
                          >
                            {row.level}
                          </span>
                          <p className="mt-1 font-bold text-zinc-800">{row.meaningVi}</p>
                        </td>
                        <td className="px-3.5 py-3 align-top">
                          <p className="font-jp text-sm font-black text-zinc-900">{row.plainJp}</p>
                          {showKana && (
                            <p className="font-jp text-[11px] text-zinc-400">{row.plainHira}</p>
                          )}
                        </td>
                        <td className="px-3.5 py-3 align-top">
                          <p className="font-jp font-black text-violet-900">{row.sonkeigoJp}</p>
                          {showKana && row.sonkeigoJp !== row.sonkeigoHira && (
                            <p className="font-jp text-[11px] text-violet-600">
                              {row.sonkeigoHira}
                            </p>
                          )}
                        </td>
                        <td className="px-3.5 py-3 align-top">
                          <p className="font-jp font-black text-emerald-900">{row.kenjougoJp}</p>
                          {showKana && row.kenjougoJp !== row.kenjougoHira && (
                            <p className="font-jp text-[11px] text-emerald-600">
                              {row.kenjougoHira}
                            </p>
                          )}
                        </td>
                        <td className="px-3.5 py-3 align-top">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-jp font-bold text-zinc-900">{row.exampleJp}</p>
                              {showKana && (
                                <p className="font-jp text-[10.5px] text-sky-700">
                                  {row.exampleHira}
                                </p>
                              )}
                              <p className="mt-0.5 text-[11px] text-zinc-600">{row.exampleVi}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                speakJapanese(row.exampleHira, { rate: speechRate })
                              }
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-900"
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
            </section>
          )}

          {/* ===================================================== */}
          {/* PILLAR 4: NGỮ PHÁP DỄ NHẦM & PHÓ TỪ HÔ ỨNG            */}
          {/* ===================================================== */}
          {activeTopic === "confusables" && (
            <section className="card-3d space-y-4 rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="sera-aurora-text font-mono text-xs font-extrabold">01</span>
                  <h2 className="sera-aurora-text text-sm font-black">
                    Phân biệt ngữ pháp dễ nhầm & Phó từ hô ứng ({filteredConfusables.length} chủ đề)
                  </h2>
                </div>

                <div className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 p-0.5 text-[11px] font-bold">
                  {[
                    { id: "all", label: "Tất cả" },
                    { id: "grammar", label: "Ngữ pháp tương đồng" },
                    { id: "adverb", label: "Phó từ hô ứng" },
                  ].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() =>
                        setConfusableCategory(c.id as "all" | "grammar" | "adverb")
                      }
                      className={`rounded-md px-2.5 py-1 transition-colors ${
                        confusableCategory === c.id
                          ? "bg-zinc-900 text-white"
                          : "text-zinc-600 hover:text-zinc-950"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {filteredConfusables.map((item) => (
                  <div
                    key={item.id}
                    className="space-y-3 rounded-2xl border border-zinc-200/80 bg-white/95 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-black ${getLevelBadgeClass(item.level)}`}
                        >
                          {item.level}
                        </span>
                        <span className="rounded bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-600">
                          {item.category === "grammar" ? "Ngữ pháp dễ nhầm" : "Phó từ hô ứng"}
                        </span>
                        <h3 className="font-jp text-sm font-black text-zinc-950">{item.title}</h3>
                      </div>
                    </div>
                    <p className="text-xs font-medium text-zinc-500">{item.summary}</p>

                    <div className="grid gap-2.5 md:grid-cols-2">
                      {item.points.map((pt) => (
                        <div
                          key={pt.label}
                          className="space-y-1.5 rounded-xl border border-zinc-200/80 bg-zinc-50/75 p-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-jp rounded bg-sky-100 px-2 py-0.5 text-[11.5px] font-black text-sky-900">
                              {pt.label}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                speakJapanese(pt.exampleHira, { rate: speechRate })
                              }
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-900"
                            >
                              <Volume2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="text-[11.5px] leading-relaxed text-zinc-600">{pt.nuance}</p>
                          <p className="font-jp text-xs font-black text-zinc-900">{pt.exampleJp}</p>
                          {showKana && (
                            <p className="font-jp text-[11px] font-medium text-sky-700">
                              {pt.exampleHira}
                            </p>
                          )}
                          <p className="text-[11px] font-medium text-zinc-600">{pt.exampleVi}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
