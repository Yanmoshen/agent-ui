/*
 * Fuzzy matching for the CommandPalette: the query must appear in order (not necessarily
 * together). Consecutive hits and a hit on the first character score higher.
 *
 * Chinese works out of the box on the characters themselves. For pinyin, pass the initials
 * as a keyword (e.g. "jdt" for 进度条): when a keyword has one letter per character of the
 * label, matched letters mark the matching characters in the label. No pinyin data ships
 * with the library; generate keywords with any pinyin tool you like.
 */

export interface FuzzyResult {
  /** Indices (by character) that matched. */
  indices: number[];
  score: number;
}

/** Subsequence match of `query` in `text`, case-insensitive. Null when it does not match. */
export function fuzzyMatch(text: string, query: string): FuzzyResult | null {
  const t = Array.from(text.toLowerCase());
  const q = Array.from(query.toLowerCase());
  if (!q.length) return { indices: [], score: 0 };
  const indices: number[] = [];
  let j = 0;
  for (let i = 0; i < t.length && j < q.length; i++) {
    if (t[i] === q[j]) {
      indices.push(i);
      j++;
    }
  }
  if (j < q.length) return null;
  let score = indices[0] === 0 ? 3 : 0;
  for (let k = 1; k < indices.length; k++) {
    if (indices[k] === indices[k - 1]! + 1) score += 2;
  }
  return { indices, score: score - indices[indices.length - 1]! * 0.01 };
}

export interface CommandMatch {
  score: number;
  /** Character indices of the label to mark. */
  label: number[];
  /** Character indices of the description to mark. */
  description: number[];
}

/** Best match of a query against a label, its description and its keywords. */
export function matchCommand(
  item: { label: string; description?: string; keywords?: readonly string[] },
  query: string,
): CommandMatch | null {
  const q = query.trim();
  if (!q) return { score: 0, label: [], description: [] };
  let best: CommandMatch | null = null;
  const consider = (m: CommandMatch) => {
    if (!best || m.score > best.score) best = m;
  };
  const onLabel = fuzzyMatch(item.label, q);
  if (onLabel) consider({ score: onLabel.score + 1, label: onLabel.indices, description: [] });
  const chars = Array.from(item.label).length;
  for (const kw of item.keywords ?? []) {
    const m = fuzzyMatch(kw, q);
    if (!m) continue;
    // initials (one letter per character) mark the label; other keywords mark nothing
    consider({
      score: m.score,
      label: Array.from(kw).length === chars ? m.indices : [],
      description: [],
    });
  }
  if (item.description) {
    const m = fuzzyMatch(item.description, q);
    if (m) consider({ score: m.score, label: [], description: m.indices });
  }
  return best;
}

/** Character indices → [start, end) ranges over UTF-16 offsets, for HighlightText. */
export function indicesToRanges(text: string, indices: readonly number[]): Array<[number, number]> {
  if (!indices.length) return [];
  const chars = Array.from(text);
  const offsets: number[] = [];
  let at = 0;
  for (const c of chars) {
    offsets.push(at);
    at += c.length;
  }
  offsets.push(at);
  const ranges: Array<[number, number]> = [];
  for (const i of [...indices].sort((a, b) => a - b)) {
    const a = offsets[i]!;
    const b = offsets[i + 1]!;
    const last = ranges[ranges.length - 1];
    if (last && last[1] === a) last[1] = b;
    else ranges.push([a, b]);
  }
  return ranges;
}
