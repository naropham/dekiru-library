/**
 * Exports all 30 lessons × (2 Kaiwa + 3 JLPT Choukai exercises) = 150 tracks
 * into a clean JSON manifest using the project's already-installed `typescript`
 * compiler — ZERO extra npm dependencies required.
 *
 * Assigns distinct per-character `roleSlot` ("narrator" | "M1" | "M2" | "F1" | "F2")
 * so even same-gender dialogues (M+M or F+F) always get clearly distinct voices!
 *
 * Usage:
 *   node scripts/export-listening-manifest.mjs
 */

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const ROOT = process.cwd();
const LISTENING_DIR = path.join(ROOT, "src", "data", "listening");

const DATA_FILES = [
  "soCapListening1to5.ts",
  "soCapListening6to10.ts",
  "soCapListening11to15.ts",
  "soTrungCapListening1to5.ts",
  "soTrungCapListening6to10.ts",
  "soTrungCapListening11to15.ts",
];

function loadTsModuleExports(filePath) {
  const source = fs.readFileSync(filePath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  });

  const mod = { exports: {} };
  const sandbox = {
    module: mod,
    exports: mod.exports,
    require: () => ({}),
  };
  vm.runInNewContext(outputText, sandbox, { filename: filePath });
  return mod.exports;
}

/**
 * Assigns distinct voice role slots ("M1", "M2", "F1", "F2") per unique speakerName
 * within a single dialogue so two characters of the same gender never share the exact same voice.
 */
function buildDialogueSegments(lines) {
  const assigned = new Map();
  let maleCount = 0;
  let femaleCount = 0;

  return lines.map((line) => {
    if (line.speaker === "narrator") {
      return {
        speaker: "narrator",
        roleSlot: "narrator",
        speakerName: line.speakerName || "Narrator",
        text: line.jp,
        pauseMs: 420,
      };
    }

    const key = `${line.speaker}:${line.speakerName || "anon"}`;
    let roleSlot = assigned.get(key);
    if (!roleSlot) {
      if (line.speaker === "M") {
        maleCount += 1;
        roleSlot = maleCount === 1 ? "M1" : "M2";
      } else {
        femaleCount += 1;
        roleSlot = femaleCount === 1 ? "F1" : "F2";
      }
      assigned.set(key, roleSlot);
    }

    return {
      speaker: line.speaker,
      roleSlot,
      speakerName: line.speakerName || roleSlot,
      text: line.jp,
      pauseMs: 420,
    };
  });
}

const allPacks = [];
for (const filename of DATA_FILES) {
  const fullPath = path.join(LISTENING_DIR, filename);
  const exp = loadTsModuleExports(fullPath);
  for (const val of Object.values(exp)) {
    if (Array.isArray(val)) {
      allPacks.push(...val);
    }
  }
}

const tracks = [];
for (const pack of allPacks) {
  for (const kaiwa of pack.kaiwa) {
    tracks.push({
      id: kaiwa.id,
      kind: "kaiwa",
      bookSlug: pack.bookSlug,
      lessonNumber: pack.lessonNumber,
      audioPath: kaiwa.audioPath,
      segments: buildDialogueSegments(kaiwa.lines),
    });
  }

  for (const ex of pack.exercises) {
    const dialogueSegs = buildDialogueSegments(ex.dialogueLines);
    const segments = [
      {
        speaker: "narrator",
        roleSlot: "narrator",
        speakerName: "Narrator",
        text: ex.narratorIntroJp,
        pauseMs: 850,
      },
      ...dialogueSegs,
    ];

    if (ex.spokenOptions) {
      if (segments.length > 0) {
        segments[segments.length - 1].pauseMs = 950;
      }
      const replyGender = ex.dialogueLines[0]?.speaker === "M" ? "F" : "M";
      const replySlot = replyGender === "F" ? "F1" : "M1";
      ex.options.forEach((opt, idx) => {
        segments.push({
          speaker: "narrator",
          roleSlot: "narrator",
          speakerName: "Narrator",
          text: `${idx + 1}`,
          pauseMs: 260,
        });
        segments.push({
          speaker: replyGender,
          roleSlot: replySlot,
          speakerName: `Option ${idx + 1}`,
          text: opt,
          pauseMs: 700,
        });
      });
    } else if (ex.narratorRepeatJp) {
      if (segments.length > 0) {
        segments[segments.length - 1].pauseMs = 800;
      }
      segments.push({
        speaker: "narrator",
        roleSlot: "narrator",
        speakerName: "Narrator",
        text: ex.narratorRepeatJp,
        pauseMs: 500,
      });
    }

    tracks.push({
      id: ex.id,
      kind: ex.mondai,
      bookSlug: pack.bookSlug,
      lessonNumber: pack.lessonNumber,
      audioPath: ex.audioPath,
      segments,
    });
  }
}

process.stdout.write(
  JSON.stringify({ totalPacks: allPacks.length, totalTracks: tracks.length, tracks })
);
