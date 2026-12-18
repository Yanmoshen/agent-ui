/*
 * Chunked WordCloud layout (d3-cloud equivalent): deterministic seeded Archimedean or
 * rectangular spiral placement on a 2px bit-packed occupancy grid. Designed to run inside
 * `runChunked` so laying out 200+ Chinese words never blocks the main thread.
 */
import { seriesColor } from './theme';

export interface WordInput {
  text: string;
  value: number;
  category?: string;
  color?: string;
  note?: string;
}

export interface PlacedWord {
  index: number;
  text: string;
  value: number;
  category?: string;
  color: string;
  gold: boolean;
  note?: string;
  fontSize: number;
  fontWeight: number;
  /** Centre x/y in surface space. */
  x: number;
  y: number;
  /** Occupied bounding box in surface space. */
  width: number;
  height: number;
  /** 0 for horizontal, 90 for vertical (Chinese vertical reading or rotated). */
  rotate: 0 | 90;
  /** Rank 0 = largest weight. */
  rank: number;
}

export interface CloudOptions {
  fontSizeRange?: readonly [number, number];
  fontWeightRange?: readonly [number, number];
  padding?: number;
  verticalRatio?: number;
  topGoldCount?: number;
  spiral?: 'archimedean' | 'rectangular';
  seed?: number;
  family?: string;
  maxWords?: number;
  /** Optional custom measurer (uses Canvas 2D in browser, CJK estimate in jsdom). */
  measure?: (text: string, fontSize: number, fontWeight: number) => number;
}

export interface CloudStepper {
  /** Places one word per call; returns true when all words are processed. */
  step: () => boolean;
  /** Current placed words. */
  result: () => PlacedWord[];
  total: number;
}

/** Deterministic PRNG (mulberry32) so layouts stay reproducible across renders. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Estimates text width accurately for CJK + Latin when Canvas 2D is unavailable. */
export function estimateTextWidth(text: string, fontSize: number): number {
  let u = 0;
  for (const ch of text) u += ch.charCodeAt(0) > 0x2e80 ? 1.02 : 0.6;
  return Math.ceil(u * fontSize);
}

/** Creates a Canvas 2D measurer if available, otherwise falls back to `estimateTextWidth`. */
function createMeasurer(family: string): (text: string, size: number, weight: number) => number {
  if (typeof document !== 'undefined') {
    try {
      const c = document.createElement('canvas');
      const ctx = c.getContext('2d');
      if (ctx) {
        return (text, size, weight) => {
          ctx.font = `${weight} ${size}px ${family}`;
          const w = ctx.measureText(text).width;
          return w > 0 ? Math.ceil(w) : estimateTextWidth(text, size);
        };
      }
    } catch {
      /* jsdom or headless without canvas */
    }
  }
  return (text, size) => estimateTextWidth(text, size);
}

/**
 * Prepares a chunkable word-cloud layout stepper. Call `step()` inside `runChunked` until it
 * returns true, then read `result()`.
 */
export function createCloudLayout(
  words: readonly WordInput[],
  width: number,
  height: number,
  opts: CloudOptions = {},
): CloudStepper {
  const {
    fontSizeRange = [13, 50],
    fontWeightRange = [500, 700],
    padding = 4,
    verticalRatio = 0.2,
    topGoldCount = 3,
    spiral = 'archimedean',
    seed = 42,
    family = 'sans-serif',
    maxWords = 250,
  } = opts;

  const valid = words
    .filter((w) => w.text && Number.isFinite(w.value) && w.value > 0)
    .slice(0, maxWords)
    .sort((a, b) => b.value - a.value);

  if (valid.length === 0 || width < 20 || height < 20) {
    return { step: () => true, result: () => [], total: 0 };
  }

  const rnd = mulberry32(seed);
  const measure = opts.measure ?? createMeasurer(family);

  const minV = valid[valid.length - 1]!.value;
  const maxV = valid[0]!.value;
  const spanV = maxV - minV;
  const [minFs, maxFs] = fontSizeRange;
  const [minFw, maxFw] = fontWeightRange;
  // Scale maximum font size down gently on small boxes and dense word lists so words pack harmoniously
  const fitMaxFs = Math.min(maxFs, Math.max(minFs + 4, Math.min(width * 0.16, height * 0.2)));
  const rawSizes = valid.map((w) => {
    const u = spanV > 0 ? Math.pow((w.value - minV) / spanV, 0.72) : 1;
    return minFs + u * (fitMaxFs - minFs);
  });
  let estArea = 0;
  for (let i = 0; i < valid.length; i++) {
    const fs = rawSizes[i]!;
    estArea += (estimateTextWidth(valid[i]!.text, fs) + padding * 2) * (fs * 1.12 + padding * 2);
  }
  const budgetArea = width * height * 0.56;
  const areaScale = estArea > budgetArea ? Math.max(0.55, Math.sqrt(budgetArea / estArea)) : 1;
  const floorFs = Math.max(9, Math.floor(minFs * areaScale));

  // 2px resolution bit-packed occupancy board (Uint32Array)
  const CELL = 2;
  const gw = Math.max(1, Math.ceil(width / CELL));
  const gh = Math.max(1, Math.ceil(height / CELL));
  const wordsPerRow = Math.ceil(gw / 32);
  const board = new Uint32Array(wordsPerRow * gh);

  const collides = (gx0: number, gy0: number, gx1: number, gy1: number): boolean => {
    if (gx0 < 0 || gy0 < 0 || gx1 > gw || gy1 > gh) return true;
    const w0 = gx0 >>> 5;
    const w1 = (gx1 - 1) >>> 5;
    for (let y = gy0; y < gy1; y++) {
      const row = y * wordsPerRow;
      for (let wi = w0; wi <= w1; wi++) {
        const b0 = wi === w0 ? gx0 & 31 : 0;
        const b1 = wi === w1 ? (gx1 - 1) & 31 : 31;
        const mask = ((0xffffffff >>> (31 - (b1 - b0))) << b0) >>> 0;
        if ((board[row + wi]! & mask) !== 0) return true;
      }
    }
    return false;
  };

  const stamp = (gx0: number, gy0: number, gx1: number, gy1: number) => {
    const w0 = gx0 >>> 5;
    const w1 = (gx1 - 1) >>> 5;
    for (let y = gy0; y < gy1; y++) {
      const row = y * wordsPerRow;
      for (let wi = w0; wi <= w1; wi++) {
        const b0 = wi === w0 ? gx0 & 31 : 0;
        const b1 = wi === w1 ? (gx1 - 1) & 31 : 31;
        const mask = ((0xffffffff >>> (31 - (b1 - b0))) << b0) >>> 0;
        board[row + wi]! |= mask;
      }
    }
  };

  // Category colours (non-gold words cycle muted companions 1..6)
  const catMap = new Map<string, number>();
  const colorOf = (w: WordInput, rank: number): { color: string; gold: boolean } => {
    if (w.color) return { color: w.color, gold: false };
    if (rank < topGoldCount) return { color: 'var(--aui-chart-1)', gold: true };
    if (w.category) {
      let c = catMap.get(w.category);
      if (c === undefined) {
        c = catMap.size;
        catMap.set(w.category, c);
      }
      return { color: seriesColor(1 + (c % 6)), gold: false };
    }
    return { color: seriesColor(1 + ((rank - topGoldCount) % 6)), gold: false };
  };

  const placed: PlacedWord[] = [];
  const aspect = width / Math.max(1, height);
  const maxSteps = Math.min(2400, Math.max(800, Math.round(Math.hypot(width, height) * 3.2)));
  let cursor = 0;

  const placeOne = (rank: number) => {
    const w = valid[rank]!;
    const u = spanV > 0 ? Math.pow((w.value - minV) / spanV, 0.72) : 1;
    let fontSize = Math.max(floorFs, Math.round(rawSizes[rank]! * areaScale));
    const fontWeight = Math.round((minFw + u * (maxFw - minFw)) / 50) * 50;

    // Keep top gold words horizontal so the headline terms read immediately
    const vertical =
      rank >= topGoldCount && verticalRatio > 0 && w.text.length <= 6 && rnd() < verticalRatio;
    const rotate: 0 | 90 = vertical ? 90 : 0;

    let tw = measure(w.text, fontSize, fontWeight);
    let th = Math.ceil(fontSize * 1.12);
    // Shrink if wider than canvas
    const maxW = (vertical ? height : width) - padding * 2 - 4;
    if (tw > maxW && maxW > 12) {
      const k = maxW / tw;
      fontSize = Math.max(minFs, Math.floor(fontSize * k));
      tw = measure(w.text, fontSize, fontWeight);
      th = Math.ceil(fontSize * 1.12);
    }
    const bw = (vertical ? th : tw) + padding * 2;
    const bh = (vertical ? tw : th) + padding * 2;
    const gwWord = Math.max(1, Math.ceil(bw / CELL));
    const ghWord = Math.max(1, Math.ceil(bh / CELL));

    // Seed start slightly around centre so clouds look organic rather than rigid
    const startX = width / 2 + (rnd() - 0.5) * Math.min(48, width * 0.14);
    const startY = height / 2 + (rnd() - 0.5) * Math.min(28, height * 0.12);
    const dir = rnd() < 0.5 ? 1 : -1;
    const { color, gold } = colorOf(w, rank);

    let dx: number;
    let dy: number;
    let rx = 0;
    let ry = 0;
    for (let s = 0; s < maxSteps; s++) {
      if (spiral === 'rectangular') {
        // Rectangular spiral step
        const k = Math.floor(Math.sqrt(s + 1));
        const rem = s - k * k;
        if (s > 0) {
          const step = 4;
          if (k % 2 === 1) {
            if (rem < k) rx += step;
            else ry += step;
          } else {
            if (rem < k) rx -= step;
            else ry -= step;
          }
        }
        dx = rx * aspect;
        dy = ry;
      } else {
        const t = s * 0.18 * dir;
        const r = Math.abs(t) * 0.95;
        dx = aspect * r * Math.cos(t);
        dy = r * Math.sin(t);
      }

      const cx = startX + dx;
      const cy = startY + dy;
      const gx0 = Math.floor((cx - bw / 2) / CELL);
      const gy0 = Math.floor((cy - bh / 2) / CELL);
      if (!collides(gx0, gy0, gx0 + gwWord, gy0 + ghWord)) {
        stamp(gx0, gy0, gx0 + gwWord, gy0 + ghWord);
        placed.push({
          index: placed.length,
          text: w.text,
          value: w.value,
          category: w.category,
          color,
          gold,
          note: w.note,
          fontSize,
          fontWeight,
          x: Math.round(cx * 10) / 10,
          y: Math.round(cy * 10) / 10,
          width: bw - padding * 2,
          height: bh - padding * 2,
          rotate,
          rank,
        });
        return;
      }
    }
  };

  return {
    total: valid.length,
    step: () => {
      if (cursor >= valid.length) return true;
      placeOne(cursor++);
      return cursor >= valid.length;
    },
    result: () => placed,
  };
}
