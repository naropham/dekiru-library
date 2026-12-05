import type {
  N3ExamSectionBlueprint,
  N3FullExamQuestion,
  N3ListeningLine,
  N3OfficialExamPaper,
} from "./fullExamTypes";
import { N3_KANJI_TIERED_EXAM_BANK } from "./n3KanjiExamBank";
import {
  N3_VOCAB_MONDAI3_CONTEXT,
  N3_VOCAB_MONDAI4_SYNONYM,
  N3_VOCAB_MONDAI5_USAGE,
} from "./n3FullExamVocab";
import {
  N3_CLOZE_PASSAGES,
  N3_GRAMMAR_MCQS,
  N3_STAR_QUESTIONS,
} from "./n3GrammarData";
import {
  N3_CLOZE_PASSAGES_EXTRA,
  N3_GRAMMAR_MCQS_EXTRA,
  N3_STAR_QUESTIONS_EXTRA,
} from "./n3FullExamGrammarExtra";
import { N3_READING_PASSAGES } from "./n3ReadingData";
import { N3_READING_EXTRA_PASSAGES } from "./n3FullExamReadingExtra";
import {
  N3_LISTENING_M1,
  N3_LISTENING_M2,
  N3_LISTENING_M3,
  type N3ListeningItem,
} from "./n3ListeningPartA";
import { N3_LISTENING_M4, N3_LISTENING_M5 } from "./n3ListeningPartB";

/** Simple deterministic PRNG hash so answer positions (1..4) are evenly balanced across all 306 questions */
function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function deterministicShuffleOptions(
  options: string[],
  correctIndex: number,
  seed: string
): { options: string[]; correctIndex: number; orderMap: number[] } {
  const indices = options.map((_, i) => i);
  let state = hashSeed(seed);
  for (let i = indices.length - 1; i > 0; i -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return {
    options: indices.map((origIdx) => options[origIdx]),
    correctIndex: indices.indexOf(correctIndex),
    orderMap: indices,
  };
}

/**
 * For Listening Mondai 4 & 5 where spoken lines contain numbered choices ("1、...", "2、...", "3、..."),
 * reorder those numbered spoken lines to match the shuffled options so audio 1/2/3 matches buttons 1/2/3!
 */
function shuffleListeningItem(
  item: N3ListeningItem
): { options: string[]; correctIndex: number; lines: N3ListeningLine[] } {
  const shuffled = deterministicShuffleOptions(item.options, item.correctIndex, item.id);

  if (item.mondai !== 4 && item.mondai !== 5) {
    return {
      options: shuffled.options,
      correctIndex: shuffled.correctIndex,
      lines: item.lines,
    };
  }

  // Separate intro/prompt lines from numbered option lines ("1、", "2、", "3、")
  const prefixLines: N3ListeningLine[] = [];
  const numberedLines: N3ListeningLine[] = [];
  for (const line of item.lines) {
    if (/^[1-4]、/.test(line.text)) {
      numberedLines.push(line);
    } else {
      prefixLines.push(line);
    }
  }

  if (numberedLines.length !== item.options.length) {
    return {
      options: item.options,
      correctIndex: item.correctIndex,
      lines: item.lines,
    };
  }

  const reorderedNumbered: N3ListeningLine[] = shuffled.orderMap.map((origIdx, newPos) => {
    const origLine = numberedLines[origIdx];
    const cleanText = origLine.text.replace(/^[1-4]、/, "");
    return {
      speaker: origLine.speaker,
      text: `${newPos + 1}、${cleanText}`,
    };
  });

  return {
    options: shuffled.options,
    correctIndex: shuffled.correctIndex,
    lines: [...prefixLines, ...reorderedNumbered],
  };
}

const EXAM_METAS: Array<{ id: string; code: string; title: string; subtitle: string }> = [
  {
    id: "n3-official-01",
    code: "ĐỀ 01",
    title: "Đề thi chuẩn JLPT N3 — Đề số 01",
    subtitle: "Trọn bộ 102 câu • 140 phút • Phủ siêu tủ Kanji, Ngữ pháp, Đọc hiểu & Nghe hiểu",
  },
  {
    id: "n3-official-02",
    code: "ĐỀ 02",
    title: "Đề thi chuẩn JLPT N3 — Đề số 02",
    subtitle: "Trọn bộ 102 câu • 140 phút • Đề độc lập hoàn toàn không trùng câu với Đề 01",
  },
  {
    id: "n3-official-03",
    code: "ĐỀ 03",
    title: "Đề thi chuẩn JLPT N3 — Đề số 03",
    subtitle: "Trọn bộ 102 câu • 140 phút • Tổng ôn bứt tốc điểm tối đa trước giờ thi",
  },
];

function buildOfficialExam(examIdx: 0 | 1 | 2): N3OfficialExamPaper {
  const meta = EXAM_METAS[examIdx];

  const allKanjiM1 = N3_KANJI_TIERED_EXAM_BANK.filter((q) => q.mondai === 1);
  const allKanjiM2 = N3_KANJI_TIERED_EXAM_BANK.filter((q) => q.mondai === 2);
  const allGramMcqs = [...N3_GRAMMAR_MCQS, ...N3_GRAMMAR_MCQS_EXTRA];
  const allStars = [...N3_STAR_QUESTIONS, ...N3_STAR_QUESTIONS_EXTRA];
  const allClozes = [...N3_CLOZE_PASSAGES, ...N3_CLOZE_PASSAGES_EXTRA];

  const allReading = [...N3_READING_PASSAGES, ...N3_READING_EXTRA_PASSAGES];
  const allShort = allReading.filter((p) => p.type === "short");
  const allMed = allReading.filter((p) => p.type === "medium");
  const allLong = allReading.filter((p) => p.type === "long");
  const allInfo = allReading.filter((p) => p.type === "info");

  let globalNum = 1;

  // =========================================================================
  // PHẦN 1: KIẾN THỨC NGÔN NGỮ (CHỮ HÁN – TỪ VỰNG) — 35 CÂU (8+6+11+5+5) — 30 PHÚT
  // =========================================================================
  const vocabQuestions: N3FullExamQuestion[] = [];
  let vLocal = 1;

  // 問題1: Cách đọc Kanji (8 câu)
  for (const q of allKanjiM1.slice(examIdx * 8, examIdx * 8 + 8)) {
    const sh = deterministicShuffleOptions([...q.options], q.correctIndex, `${meta.id}-${q.id}`);
    vocabQuestions.push({
      localNum: vLocal++,
      globalNum: globalNum++,
      section: "vocab",
      mondaiNum: 1,
      mondaiTitle: "問題1 • Cách đọc Kanji (8 câu)",
      promptSentence: {
        before: q.before,
        highlight: q.target,
        kind: "underline",
        after: q.after,
      },
      options: sh.options,
      correctIndex: sh.correctIndex,
      translationVi: q.translationVi,
      explanation: `${q.hanViet} (${q.meaningVi}) — ${q.explanation}`,
    });
  }

  // 問題2: Cách viết Kanji (6 câu)
  for (const q of allKanjiM2.slice(examIdx * 6, examIdx * 6 + 6)) {
    const sh = deterministicShuffleOptions([...q.options], q.correctIndex, `${meta.id}-${q.id}`);
    vocabQuestions.push({
      localNum: vLocal++,
      globalNum: globalNum++,
      section: "vocab",
      mondaiNum: 2,
      mondaiTitle: "問題2 • Cách viết Kanji (6 câu)",
      promptSentence: {
        before: q.before,
        highlight: q.target,
        kind: "underline",
        after: q.after,
      },
      options: sh.options,
      correctIndex: sh.correctIndex,
      translationVi: q.translationVi,
      explanation: `${q.hanViet} (${q.meaningVi}) — ${q.explanation}`,
    });
  }

  // 問題3: Ngữ cảnh điền từ (11 câu)
  for (const q of N3_VOCAB_MONDAI3_CONTEXT.slice(examIdx * 11, examIdx * 11 + 11)) {
    const sh = deterministicShuffleOptions([...q.options], q.correctIndex, `${meta.id}-${q.id}`);
    vocabQuestions.push({
      localNum: vLocal++,
      globalNum: globalNum++,
      section: "vocab",
      mondaiNum: 3,
      mondaiTitle: "問題3 • Ngữ cảnh điền từ (11 câu)",
      promptSentence: {
        before: q.before,
        highlight: "（　）",
        kind: "blank",
        after: q.after,
      },
      options: sh.options,
      correctIndex: sh.correctIndex,
      translationVi: q.translationVi,
      explanation: q.explanation,
    });
  }

  // 問題4: Từ đồng nghĩa (5 câu)
  for (const q of N3_VOCAB_MONDAI4_SYNONYM.slice(examIdx * 5, examIdx * 5 + 5)) {
    const sh = deterministicShuffleOptions([...q.options], q.correctIndex, `${meta.id}-${q.id}`);
    vocabQuestions.push({
      localNum: vLocal++,
      globalNum: globalNum++,
      section: "vocab",
      mondaiNum: 4,
      mondaiTitle: "問題4 • Từ đồng nghĩa (5 câu)",
      promptSentence: {
        before: q.before,
        highlight: q.target,
        kind: "underline",
        after: q.after,
      },
      questionText: "Chọn từ/cụm gần nghĩa nhất với phần gạch chân:",
      options: sh.options,
      correctIndex: sh.correctIndex,
      translationVi: q.translationVi,
      explanation: q.explanation,
    });
  }

  // 問題5: Cách dùng từ trong câu (5 câu)
  for (const q of N3_VOCAB_MONDAI5_USAGE.slice(examIdx * 5, examIdx * 5 + 5)) {
    const sh = deterministicShuffleOptions([...q.options], q.correctIndex, `${meta.id}-${q.id}`);
    vocabQuestions.push({
      localNum: vLocal++,
      globalNum: globalNum++,
      section: "vocab",
      mondaiNum: 5,
      mondaiTitle: "問題5 • Cách dùng từ trong câu (5 câu)",
      usageTargetWord: { word: q.word, reading: q.reading },
      questionText: "Chọn câu sử dụng đúng nghĩa và ngữ cảnh nhất cho từ dưới đây:",
      options: sh.options,
      correctIndex: sh.correctIndex,
      explanation: q.explanation,
    });
  }

  const section1: N3ExamSectionBlueprint = {
    id: "vocab",
    order: 1,
    label: "Phần 1: Chữ Hán – Từ vựng",
    jpLabel: "言語知識（文字・語彙）",
    durationMinutes: 30,
    maxScore: 60,
    minPassScore: 19,
    questions: vocabQuestions,
  };

  // =========================================================================
  // PHẦN 2: NGỮ PHÁP – ĐỌC HIỂU — 39 CÂU (23 NP + 16 ĐH) — 70 PHÚT
  // =========================================================================
  const grQuestions: N3FullExamQuestion[] = [];
  let grLocal = 1;

  // 問題1: Chọn dạng ngữ pháp (13 câu)
  for (const q of allGramMcqs.slice(examIdx * 13, examIdx * 13 + 13)) {
    const sh = deterministicShuffleOptions([...q.options], q.correctIndex, `${meta.id}-${q.id}`);
    grQuestions.push({
      localNum: grLocal++,
      globalNum: globalNum++,
      section: "grammar_reading",
      mondaiNum: 1,
      mondaiTitle: "問題1 • Chọn dạng ngữ pháp (13 câu)",
      promptSentence: {
        before: q.beforeJp,
        highlight: "（　）",
        kind: "blank",
        after: q.afterJp,
      },
      options: sh.options,
      correctIndex: sh.correctIndex,
      translationVi: q.translationVi,
      explanation: q.explanation,
    });
  }

  // 問題2: Sắp xếp câu ★ (5 câu)
  for (const q of allStars.slice(examIdx * 5, examIdx * 5 + 5)) {
    grQuestions.push({
      localNum: grLocal++,
      globalNum: globalNum++,
      section: "grammar_reading",
      mondaiNum: 2,
      mondaiTitle: "問題2 • Sắp xếp câu tìm ★ (5 câu)",
      starPrompt: {
        before: q.beforeJp,
        after: q.afterJp,
        starSlot: q.starSlot,
      },
      questionText: "Sắp xếp 4 mảnh theo đúng ngữ pháp và chọn mảnh điền vào vị trí ★:",
      options: [...q.choices],
      correctIndex: q.correctOrder[q.starSlot],
      translationVi: `${q.fullSentenceJp} — ${q.translationVi}`,
      explanation: q.explanation,
    });
  }

  // 問題3: Ngữ pháp trong đoạn văn (5 câu)
  const cloze = allClozes[examIdx];
  for (const blank of cloze.blanks) {
    const sh = deterministicShuffleOptions(
      [...blank.options],
      blank.correctIndex,
      `${meta.id}-${cloze.id}-${blank.blankNumber}`
    );
    grQuestions.push({
      localNum: grLocal++,
      globalNum: globalNum++,
      section: "grammar_reading",
      mondaiNum: 3,
      mondaiTitle: "問題3 • Ngữ pháp trong đoạn văn (5 câu)",
      passageContext: {
        title: cloze.title,
        paragraphs: [],
        clozeSegments: cloze.segments,
        highlightBlankNum: blank.blankNumber,
      },
      questionText: `Chọn đáp án thích hợp nhất điền vào ô trống [${blank.blankNumber}]:`,
      options: sh.options,
      correctIndex: sh.correctIndex,
      translationVi: cloze.translationVi,
      explanation: blank.explanation,
    });
  }

  // 問題4: Đọc hiểu — Đoạn văn ngắn (4 bài × 1 = 4 câu)
  for (const p of allShort.slice(examIdx * 4, examIdx * 4 + 4)) {
    for (const rq of p.questions) {
      const sh = deterministicShuffleOptions([...rq.options], rq.correctIndex, `${meta.id}-${rq.id}`);
      grQuestions.push({
        localNum: grLocal++,
        globalNum: globalNum++,
        section: "grammar_reading",
        mondaiNum: 4,
        mondaiTitle: "問題4 • Đọc hiểu đoạn ngắn (4 câu)",
        passageContext: {
          title: p.titleJp,
          paragraphs: p.paragraphs,
        },
        questionText: rq.questionJp,
        options: sh.options,
        correctIndex: sh.correctIndex,
        translationVi: `${rq.questionVi} — Chứng cứ: 「${rq.evidenceJp}」`,
        explanation: rq.explanation,
      });
    }
  }

  // 問題5: Đọc hiểu — Đoạn văn trung bình (2 bài × 3 = 6 câu)
  for (const p of allMed.slice(examIdx * 2, examIdx * 2 + 2)) {
    for (const rq of p.questions) {
      const sh = deterministicShuffleOptions([...rq.options], rq.correctIndex, `${meta.id}-${rq.id}`);
      grQuestions.push({
        localNum: grLocal++,
        globalNum: globalNum++,
        section: "grammar_reading",
        mondaiNum: 5,
        mondaiTitle: "問題5 • Đọc hiểu đoạn trung bình (6 câu)",
        passageContext: {
          title: p.titleJp,
          paragraphs: p.paragraphs,
        },
        questionText: rq.questionJp,
        options: sh.options,
        correctIndex: sh.correctIndex,
        translationVi: `${rq.questionVi} — Chứng cứ: 「${rq.evidenceJp}」`,
        explanation: rq.explanation,
      });
    }
  }

  // 問題6: Đọc hiểu — Đoạn văn dài (1 bài × 4 = 4 câu)
  const longP = allLong[examIdx];
  for (const rq of longP.questions) {
    const sh = deterministicShuffleOptions([...rq.options], rq.correctIndex, `${meta.id}-${rq.id}`);
    grQuestions.push({
      localNum: grLocal++,
      globalNum: globalNum++,
      section: "grammar_reading",
      mondaiNum: 6,
      mondaiTitle: "問題6 • Đọc hiểu đoạn dài (4 câu)",
      passageContext: {
        title: longP.titleJp,
        paragraphs: longP.paragraphs,
      },
      questionText: rq.questionJp,
      options: sh.options,
      correctIndex: sh.correctIndex,
      translationVi: `${rq.questionVi} — Chứng cứ: 「${rq.evidenceJp}」`,
      explanation: rq.explanation,
    });
  }

  // 問題7: Đọc hiểu — Tìm kiếm thông tin (1 bài × 2 = 2 câu)
  const infoP = allInfo[examIdx];
  for (const rq of infoP.questions) {
    const sh = deterministicShuffleOptions([...rq.options], rq.correctIndex, `${meta.id}-${rq.id}`);
    grQuestions.push({
      localNum: grLocal++,
      globalNum: globalNum++,
      section: "grammar_reading",
      mondaiNum: 7,
      mondaiTitle: "問題7 • Tìm kiếm thông tin (2 câu)",
      passageContext: {
        title: infoP.titleJp,
        paragraphs: infoP.paragraphs,
        infoTable: infoP.infoTable,
      },
      questionText: rq.questionJp,
      options: sh.options,
      correctIndex: sh.correctIndex,
      translationVi: `${rq.questionVi} — Chứng cứ: 「${rq.evidenceJp}」`,
      explanation: rq.explanation,
    });
  }

  const section2: N3ExamSectionBlueprint = {
    id: "grammar_reading",
    order: 2,
    label: "Phần 2: Ngữ pháp – Đọc hiểu",
    jpLabel: "言語知識（文法）・読解",
    durationMinutes: 70,
    maxScore: 60,
    minPassScore: 19,
    questions: grQuestions,
  };

  // =========================================================================
  // PHẦN 3: NGHE HIỂU (聴解 — CHŌKAI) — 28 CÂU (6+6+3+4+9) — 40 PHÚT
  // =========================================================================
  const listenQuestions: N3FullExamQuestion[] = [];
  let lLocal = 1;

  const pushListeningGroup = (
    items: N3ListeningItem[],
    mondaiNum: number,
    mondaiTitle: string
  ) => {
    for (const item of items) {
      const sh = shuffleListeningItem(item);
      listenQuestions.push({
        localNum: lLocal++,
        globalNum: globalNum++,
        section: "listening",
        mondaiNum,
        mondaiTitle,
        listeningContext: {
          situationJp: item.situationJp,
          situationVi: item.situationVi,
          lines: sh.lines,
          hideOptionsOnPaper: item.hideOptionsOnPaper,
        },
        questionText: item.questionText,
        options: sh.options,
        correctIndex: sh.correctIndex,
        translationVi: item.translationVi,
        explanation: item.explanation,
      });
    }
  };

  pushListeningGroup(
    N3_LISTENING_M1.slice(examIdx * 6, examIdx * 6 + 6),
    1,
    "問題1 • Hiểu chủ đề / hành động tiếp theo (6 câu)"
  );
  pushListeningGroup(
    N3_LISTENING_M2.slice(examIdx * 6, examIdx * 6 + 6),
    2,
    "問題2 • Hiểu điểm chính (6 câu)"
  );
  pushListeningGroup(
    N3_LISTENING_M3.slice(examIdx * 3, examIdx * 3 + 3),
    3,
    "問題3 • Hiểu khái quát (3 câu)"
  );
  pushListeningGroup(
    N3_LISTENING_M4.slice(examIdx * 4, examIdx * 4 + 4),
    4,
    "問題4 • Diễn đạt bằng lời nói (4 câu)"
  );
  pushListeningGroup(
    N3_LISTENING_M5.slice(examIdx * 9, examIdx * 9 + 9),
    5,
    "問題5 • Phản xạ nhanh (9 câu)"
  );

  const section3: N3ExamSectionBlueprint = {
    id: "listening",
    order: 3,
    label: "Phần 3: Nghe hiểu (Chōkai)",
    jpLabel: "聴解",
    durationMinutes: 40,
    maxScore: 60,
    minPassScore: 19,
    questions: listenQuestions,
  };

  return {
    id: meta.id,
    code: meta.code,
    title: meta.title,
    subtitle: meta.subtitle,
    totalMinutes: 140,
    totalQuestions: vocabQuestions.length + grQuestions.length + listenQuestions.length,
    sections: [section1, section2, section3],
  };
}

export const N3_OFFICIAL_EXAMS: N3OfficialExamPaper[] = [
  buildOfficialExam(0),
  buildOfficialExam(1),
  buildOfficialExam(2),
];
