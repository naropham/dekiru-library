"use client";

import type { KanjiVgData } from "@/app/api/kanji-strokes/[hex]/route";

export interface StrokePoint {
  x: number; // normalized 0..100
  y: number; // normalized 0..100
}

export interface CharGradeResult {
  char: string;
  score: number; // 0..100
  passed: boolean;
  shapeScore: number; // 0..100
  strokeCountScore: number; // 0..100
  orderDirectionScore: number; // 0..100
  userStrokeCount: number;
  expectedStrokeCount: number;
  feedback: string[];
}

const GRID = 64;
const strokeCache = new Map<string, KanjiVgData | null>();

export function charToKanjiVgHex(char: string): string {
  const cp = char.codePointAt(0);
  if (!cp) return "";
  return cp.toString(16).toLowerCase().padStart(5, "0");
}

export async function fetchKanjiVgData(char: string): Promise<KanjiVgData | null> {
  const hex = charToKanjiVgHex(char);
  if (!hex) return null;
  if (strokeCache.has(hex)) return strokeCache.get(hex) ?? null;

  try {
    const res = await fetch(`/api/kanji-strokes/${hex}`);
    if (!res.ok) {
      strokeCache.set(hex, null);
      return null;
    }
    const data = (await res.json()) as KanjiVgData;
    strokeCache.set(hex, data);
    return data;
  } catch {
    return null;
  }
}

/** Sample an SVG path string into N evenly-spaced points in 0..100 space */
function sampleSvgPath(d: string, samples = 14): StrokePoint[] {
  if (typeof document === "undefined") return [];
  const ns = "http://www.w3.org/2000/svg";
  const pathEl = document.createElementNS(ns, "path");
  pathEl.setAttribute("d", d);
  let totalLen = 0;
  try {
    totalLen = pathEl.getTotalLength();
  } catch {
    return [];
  }
  if (!totalLen || !Number.isFinite(totalLen)) return [];

  const pts: StrokePoint[] = [];
  const scale = 100 / 109;
  for (let i = 0; i < samples; i++) {
    const p = pathEl.getPointAtLength((totalLen * i) / (samples - 1));
    pts.push({ x: p.x * scale, y: p.y * scale });
  }
  return pts;
}

/** Resample a user polyline stroke into N evenly-spaced points */
function resamplePolyline(stroke: StrokePoint[], samples = 14): StrokePoint[] {
  if (stroke.length === 0) return [];
  if (stroke.length === 1) return Array.from({ length: samples }, () => ({ ...stroke[0] }));

  const segLens: number[] = [0];
  let total = 0;
  for (let i = 1; i < stroke.length; i++) {
    const dx = stroke[i].x - stroke[i - 1].x;
    const dy = stroke[i].y - stroke[i - 1].y;
    total += Math.hypot(dx, dy);
    segLens.push(total);
  }
  if (total < 0.01) {
    return Array.from({ length: samples }, () => ({ ...stroke[0] }));
  }

  const out: StrokePoint[] = [];
  let segIdx = 0;
  for (let i = 0; i < samples; i++) {
    const target = (total * i) / (samples - 1);
    while (segIdx < segLens.length - 2 && segLens[segIdx + 1] < target) {
      segIdx++;
    }
    const segStart = segLens[segIdx];
    const segEnd = segLens[segIdx + 1];
    const t = segEnd > segStart ? (target - segStart) / (segEnd - segStart) : 0;
    out.push({
      x: stroke[segIdx].x + (stroke[segIdx + 1].x - stroke[segIdx].x) * t,
      y: stroke[segIdx].y + (stroke[segIdx + 1].y - stroke[segIdx].y) * t,
    });
  }
  return out;
}

interface BBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  cx: number;
  cy: number;
  size: number;
}

function computeBBox(strokes: StrokePoint[][]): BBox {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const s of strokes) {
    for (const p of s) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
  }
  if (!Number.isFinite(minX)) {
    return { minX: 0, maxX: 100, minY: 0, maxY: 100, cx: 50, cy: 50, size: 100 };
  }
  const w = Math.max(maxX - minX, 12);
  const h = Math.max(maxY - minY, 12);
  return {
    minX,
    maxX,
    minY,
    maxY,
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    size: Math.max(w, h),
  };
}

/** Gently normalize user strokes toward the reference bounding box (tolerant to position & scale) */
function alignStrokesToTarget(
  userStrokes: StrokePoint[][],
  refBox: BBox
): StrokePoint[][] {
  const uBox = computeBBox(userStrokes);
  // Keep aspect ratio; clamp extreme scaling so a tiny dot can't blow up into a whole Kanji
  const rawScale = refBox.size / Math.max(uBox.size, 18);
  const scale = Math.max(0.6, Math.min(1.55, rawScale));

  return userStrokes.map((s) =>
    s.map((p) => ({
      x: (p.x - uBox.cx) * scale + refBox.cx,
      y: (p.y - uBox.cy) * scale + refBox.cy,
    }))
  );
}

/** Rasterize polylines onto a 64x64 binary mask */
function rasterizePolylines(strokes: StrokePoint[][], lineWidth = 4.2): Uint8Array {
  const canvas = document.createElement("canvas");
  canvas.width = GRID;
  canvas.height = GRID;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, GRID, GRID);
  ctx.strokeStyle = "#000";
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const scale = GRID / 100;
  for (const s of strokes) {
    if (s.length === 0) continue;
    ctx.beginPath();
    ctx.moveTo(s[0].x * scale, s[0].y * scale);
    if (s.length === 1) {
      ctx.lineTo(s[0].x * scale + 0.5, s[0].y * scale + 0.5);
    } else {
      for (let i = 1; i < s.length; i++) {
        ctx.lineTo(s[i].x * scale, s[i].y * scale);
      }
    }
    ctx.stroke();
  }

  const img = ctx.getImageData(0, 0, GRID, GRID).data;
  const mask = new Uint8Array(GRID * GRID);
  for (let i = 0; i < GRID * GRID; i++) {
    mask[i] = img[i * 4 + 3] > 60 ? 1 : 0;
  }
  return mask;
}

/** Fallback font rasterizer if KanjiVG data is unavailable offline */
function rasterizeFontFallback(char: string): Uint8Array {
  const canvas = document.createElement("canvas");
  canvas.width = GRID;
  canvas.height = GRID;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, GRID, GRID);
  ctx.fillStyle = "#000";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${Math.round(GRID * 0.78)}px "Klee One", "Noto Sans JP", sans-serif`;
  ctx.fillText(char, GRID / 2, GRID / 2 + 2);

  const img = ctx.getImageData(0, 0, GRID, GRID).data;
  const mask = new Uint8Array(GRID * GRID);
  for (let i = 0; i < GRID * GRID; i++) {
    mask[i] = img[i * 4 + 3] > 70 ? 1 : 0;
  }
  return mask;
}

/** Fast 2-pass Chamfer distance transform on a 64x64 binary mask */
function computeDistanceField(mask: Uint8Array): Float32Array {
  const INF = 1e6;
  const dist = new Float32Array(GRID * GRID);
  for (let i = 0; i < GRID * GRID; i++) {
    dist[i] = mask[i] ? 0 : INF;
  }

  // Forward pass
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      const idx = y * GRID + x;
      let d = dist[idx];
      if (x > 0) d = Math.min(d, dist[idx - 1] + 1);
      if (y > 0) d = Math.min(d, dist[idx - GRID] + 1);
      if (x > 0 && y > 0) d = Math.min(d, dist[idx - GRID - 1] + 1.414);
      if (x < GRID - 1 && y > 0) d = Math.min(d, dist[idx - GRID + 1] + 1.414);
      dist[idx] = d;
    }
  }
  // Backward pass
  for (let y = GRID - 1; y >= 0; y--) {
    for (let x = GRID - 1; x >= 0; x--) {
      const idx = y * GRID + x;
      let d = dist[idx];
      if (x < GRID - 1) d = Math.min(d, dist[idx + 1] + 1);
      if (y < GRID - 1) d = Math.min(d, dist[idx + GRID] + 1);
      if (x < GRID - 1 && y < GRID - 1) d = Math.min(d, dist[idx + GRID + 1] + 1.414);
      if (x > 0 && y < GRID - 1) d = Math.min(d, dist[idx + GRID - 1] + 1.414);
      dist[idx] = d;
    }
  }
  return dist;
}

/** Compute bidirectional shape accuracy (0..100) via soft distance-weighted Precision & Recall */
function computeShapeSimilarity(userMask: Uint8Array, refMask: Uint8Array): number {
  let uCount = 0;
  let rCount = 0;
  for (let i = 0; i < GRID * GRID; i++) {
    if (userMask[i]) uCount++;
    if (refMask[i]) rCount++;
  }
  if (uCount < 8 || rCount < 8) return 0;

  const distToRef = computeDistanceField(refMask);
  const distToUser = computeDistanceField(userMask);

  // Soft Gaussian decay (sigma = 4.6px on 64x64 grid — forgiving to natural handwriting jitter,
  // yet sharply penalizes wrong Kanji or missing radicals)
  const sigma2 = 2 * 4.6 * 4.6;

  let precSum = 0;
  let recSum = 0;
  for (let i = 0; i < GRID * GRID; i++) {
    if (userMask[i]) {
      const d = distToRef[i];
      precSum += Math.exp(-(d * d) / sigma2);
    }
    if (refMask[i]) {
      const d = distToUser[i];
      recSum += Math.exp(-(d * d) / sigma2);
    }
  }

  const precision = precSum / uCount;
  const recall = recSum / rCount;
  if (precision + recall === 0) return 0;

  const f1 = (2 * precision * recall) / (precision + recall);
  // Penalize excessive scribbling (ink ratio > 2.1x reference)
  const inkRatio = uCount / rCount;
  const scribblePenalty = inkRatio > 2.0 ? Math.max(0.45, 1 - (inkRatio - 2.0) * 0.25) : 1;

  return Math.round(Math.max(0, Math.min(100, f1 * scribblePenalty * 100)));
}

/** Compare single resampled strokes (direction + position) -> 0..1 */
function strokePairSimilarity(u: StrokePoint[], r: StrokePoint[]): number {
  const n = Math.min(u.length, r.length);
  if (n < 2) return 0;

  // Point-to-point distance similarity
  let distSum = 0;
  for (let i = 0; i < n; i++) {
    distSum += Math.hypot(u[i].x - r[i].x, u[i].y - r[i].y);
  }
  const avgDist = distSum / n;
  const posSim = Math.exp(-(avgDist * avgDist) / (2 * 24 * 24));

  // Direction cosine similarity (start -> end)
  const udx = u[n - 1].x - u[0].x;
  const udy = u[n - 1].y - u[0].y;
  const rdx = r[n - 1].x - r[0].x;
  const rdy = r[n - 1].y - r[0].y;
  const uLen = Math.hypot(udx, udy);
  const rLen = Math.hypot(rdx, rdy);

  let dirSim = 0.7;
  if (uLen > 3 && rLen > 3) {
    const cos = (udx * rdx + udy * rdy) / (uLen * rLen);
    // Map [-1, 1] -> [0, 1]
    dirSim = (cos + 1) / 2;
  }

  return posSim * 0.62 + dirSim * 0.38;
}

/** Compute stroke order & direction similarity (0..100) */
function computeOrderDirectionScore(
  alignedUser: StrokePoint[][],
  refSampled: StrokePoint[][]
): number {
  const U = alignedUser.length;
  const R = refSampled.length;
  if (U === 0 || R === 0) return 0;

  const uRes = alignedUser.map((s) => resamplePolyline(s, 14));

  // Monotonic alignment (order-preserving DP) so writing in right order scores highest
  const dp: number[][] = Array.from({ length: U + 1 }, () => Array(R + 1).fill(0));
  for (let i = 1; i <= U; i++) {
    for (let j = 1; j <= R; j++) {
      const sim = strokePairSimilarity(uRes[i - 1], refSampled[j - 1]);
      dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1] + sim);
    }
  }

  const matchedTotal = dp[U][R];
  const denom = Math.max(U, R);
  return Math.round(Math.max(0, Math.min(100, (matchedTotal / denom) * 100)));
}

/** Grade a single handwritten Kanji box against KanjiVG ground truth (with font fallback) */
export async function gradeSingleKanji(
  char: string,
  rawUserStrokes: StrokePoint[][],
  fallbackStrokeCount?: number
): Promise<CharGradeResult> {
  // Filter out accidental tiny taps (< 2 points and negligible length)
  const userStrokes = rawUserStrokes.filter((s) => {
    if (s.length < 2) return false;
    let len = 0;
    for (let i = 1; i < s.length; i++) {
      len += Math.hypot(s[i].x - s[i - 1].x, s[i].y - s[i - 1].y);
    }
    return len >= 1.5;
  });

  const vg = await fetchKanjiVgData(char);
  const expectedStrokes = vg?.strokeCount ?? fallbackStrokeCount ?? 6;

  if (userStrokes.length === 0) {
    return {
      char,
      score: 0,
      passed: false,
      shapeScore: 0,
      strokeCountScore: 0,
      orderDirectionScore: 0,
      userStrokeCount: 0,
      expectedStrokeCount: expectedStrokes,
      feedback: [`Chưa viết chữ 「${char}」.`],
    };
  }

  let shapeScore = 0;
  let orderDirectionScore = 0;

  if (vg && vg.strokes.length > 0) {
    const refSampled = vg.strokes.map((st) => sampleSvgPath(st.d, 14)).filter((p) => p.length > 0);
    const refBox = computeBBox(refSampled);
    const alignedUser = alignStrokesToTarget(userStrokes, refBox);

    const refMask = rasterizePolylines(refSampled, 4.4);
    const userMask = rasterizePolylines(alignedUser, 4.4);

    shapeScore = computeShapeSimilarity(userMask, refMask);
    orderDirectionScore = computeOrderDirectionScore(alignedUser, refSampled);
  } else {
    // Offline fallback using font bitmap
    const refBox: BBox = { minX: 12, maxX: 88, minY: 12, maxY: 88, cx: 50, cy: 50, size: 76 };
    const alignedUser = alignStrokesToTarget(userStrokes, refBox);
    const refMask = rasterizeFontFallback(char);
    const userMask = rasterizePolylines(alignedUser, 4.8);
    shapeScore = computeShapeSimilarity(userMask, refMask);
    orderDirectionScore = shapeScore;
  }

  // Stroke count accuracy
  const diff = Math.abs(userStrokes.length - expectedStrokes);
  let strokeCountScore = 100;
  if (diff === 0) {
    strokeCountScore = 100;
  } else if (diff === 1) {
    strokeCountScore = 84;
  } else if (diff === 2) {
    strokeCountScore = 66;
  } else {
    strokeCountScore = Math.max(10, Math.round(100 - (diff / Math.max(expectedStrokes, 3)) * 115));
  }

  // Final weighted score
  let finalScore = Math.round(
    shapeScore * 0.54 + strokeCountScore * 0.22 + orderDirectionScore * 0.24
  );

  // Guardrail: if shape itself is clearly wrong (< 42%), cap total score so matching stroke count alone cannot pass!
  if (shapeScore < 42) {
    finalScore = Math.min(finalScore, Math.round(shapeScore * 1.1));
  }

  const passed = finalScore >= 62 && shapeScore >= 52;

  const feedback: string[] = [];
  if (userStrokes.length < expectedStrokes) {
    feedback.push(
      `Thiếu ${expectedStrokes - userStrokes.length} nét (${userStrokes.length}/${expectedStrokes} nét).`
    );
  } else if (userStrokes.length > expectedStrokes) {
    feedback.push(
      `Thừa ${userStrokes.length - expectedStrokes} nét (${userStrokes.length}/${expectedStrokes} nét).`
    );
  }

  if (shapeScore < 52) {
    feedback.push("Cấu trúc bộ thủ & vị trí nét chưa khớp với chữ chuẩn.");
  } else if (shapeScore < 72) {
    feedback.push("Hình dáng khá gần đúng, cần căn chỉnh tỉ lệ bộ thủ cân đối hơn.");
  }

  if (vg && orderDirectionScore < 55 && shapeScore >= 45) {
    feedback.push("Thứ tự hoặc chiều viết một số nét chưa đúng chuẩn (xem lại video hướng dẫn).");
  }

  if (feedback.length === 0) {
    feedback.push(
      finalScore >= 82
        ? "Viết rất chuẩn nét, cân đối và đúng thứ tự!"
        : "Đạt yêu cầu! Nét chữ rõ ràng."
    );
  }

  return {
    char,
    score: finalScore,
    passed,
    shapeScore,
    strokeCountScore,
    orderDirectionScore,
    userStrokeCount: userStrokes.length,
    expectedStrokeCount: expectedStrokes,
    feedback,
  };
}
