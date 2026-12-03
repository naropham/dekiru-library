import {
  DialogueTrack,
  DifficultyLevel,
  EssayPromptItem,
  GrammarPoint,
  KanjiItem,
  PracticeQuestion,
  VocabItem,
} from "@/types/dekiru";

export function makeStcVocab(
  lesson: number,
  rows: [string, string, string, string?, string?, string?, string?][]
): VocabItem[] {
  return rows.map(
    (
      [kanji, kana, meaning, pos = "Từ vựng", exampleJp = "", exampleKana = "", exampleVi = ""],
      idx
    ) => ({
      id: `stc-${lesson}-v${idx + 1}`,
      kanji,
      kana,
      romaji: "",
      meaning,
      pos,
      exampleJp,
      exampleKana,
      exampleVi,
    })
  );
}

export function makeStcKanji(
  lesson: number,
  rows: [string, string, string, string[], string[], number, string, [string, string, string][]][]
): KanjiItem[] {
  return rows.map(
    ([char, hanViet, meaning, onyomi, kunyomi, strokes, mnemonic, compounds], idx) => ({
      id: `stc-${lesson}-k${idx + 1}`,
      char,
      hanViet,
      meaning,
      onyomi,
      kunyomi,
      strokes,
      radicals: `${char} (${hanViet})`,
      mnemonic,
      compounds: compounds.map(([word, reading, m]) => ({ word, reading, meaning: m })),
    })
  );
}

export function makeStcGrammar(
  lesson: number,
  rows: [string, string, string, string, [string, string, string][], string?][]
): GrammarPoint[] {
  return rows.map(([pattern, meaning, formation, explanation, examples, note], idx) => ({
    id: `stc-${lesson}-g${idx + 1}`,
    pattern,
    meaning,
    formation,
    explanation,
    note,
    examples: examples.map(([jp, kana, vi]) => ({ jp, kana, vi })),
  }));
}

export function makeStcPractice(
  lesson: number,
  rows: [PracticeQuestion["type"], string, string[], number, string, string?][]
): PracticeQuestion[] {
  return rows.map(([type, prompt, options, correctIndex, explanation, promptKana], idx) => ({
    id: `stc-${lesson}-p${idx + 1}`,
    type,
    prompt,
    promptKana,
    options,
    correctIndex,
    explanation,
  }));
}

export function makeStcEssays(
  lesson: number,
  rows: [EssayPromptItem["category"], DifficultyLevel, string, string, number, number?, string?][]
): EssayPromptItem[] {
  return rows.map(([category, difficulty, question, answer, points, gridBoxes, hint], idx) => ({
    id: `stc-${lesson}-e${idx + 1}`,
    category,
    difficulty,
    question,
    answer,
    points,
    gridBoxes,
    hint,
  }));
}

export function makeStcDialogues(
  lesson: number,
  tracks: [string, string, [string, string, string, string][]][]
): DialogueTrack[] {
  return tracks.map(([title, situation, lines], idx) => ({
    id: `stc-${lesson}-d${idx + 1}`,
    title,
    situation,
    lines: lines.map(([speaker, jp, kana, vi]) => ({ speaker, jp, kana, vi })),
  }));
}
