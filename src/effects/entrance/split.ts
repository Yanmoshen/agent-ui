/*
 * Text splitting for the entrance effects. Pure functions, no DOM.
 *
 * Text becomes a list of tokens: spaces, line breaks and groups. A group is a run that
 * must not wrap inside (a Latin word, or one CJK character with the punctuation that may
 * not start or end a line); each group holds the units that animate one by one.
 *
 *   split="char"  units are graphemes (Intl.Segmenter, falling back to Array.from), so
 *                 "👍🏽", "é" and "中" each count as one
 *   split="word"  each word is one unit (Intl.Segmenter words, which also finds Chinese
 *                 words; falling back to whitespace)
 */
import * as React from 'react';

export type SplitBy = 'char' | 'word';

export type SplitToken =
  { type: 'space'; text: string } | { type: 'break' } | { type: 'group'; units: string[] };

type Segmenter = {
  segment(input: string): Iterable<{ segment: string; isWordLike?: boolean }>;
};
type SegmenterCtor = new (
  locale?: string,
  options?: { granularity: 'grapheme' | 'word' },
) => Segmenter;

function segmenterCtor(): SegmenterCtor | undefined {
  return (Intl as unknown as { Segmenter?: SegmenterCtor }).Segmenter;
}

const cache = new Map<string, Segmenter>();
function segmenter(granularity: 'grapheme' | 'word'): Segmenter | undefined {
  const Ctor = segmenterCtor();
  if (!Ctor) return undefined;
  let s = cache.get(granularity);
  if (!s) {
    s = new Ctor(undefined, { granularity });
    cache.set(granularity, s);
  }
  return s;
}

/** User-perceived characters. `Array.from` (code points) when Intl.Segmenter is missing. */
export function graphemes(text: string, useSegmenter = true): string[] {
  const seg = useSegmenter ? segmenter('grapheme') : undefined;
  if (!seg) return Array.from(text);
  return Array.from(seg.segment(text), (s) => s.segment);
}

const SPACE = /^[^\S\n]+$/;
// characters that break between each other: Han, kana, fullwidth forms, emoji
const ALONE =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\u3000-\u303f\uff00-\uffef]|\p{Extended_Pictographic}/u;
// may not start a line (attach to the unit before) / may not end one (attach to the next)
const CLOSE = /^[，。、；：！？）》」』】〉”’,.;:!?)\]}%…—·～~]+$/u;
const OPEN = /^[（《「『【〈“‘([{]+$/u;

/** Splits text into tokens; see the module comment. */
export function splitText(text: string, by: SplitBy = 'char', useSegmenter = true): SplitToken[] {
  const tokens: SplitToken[] = [];
  let group: string[] | null = null;
  let pendingOpen: string[] = [];
  // true when the open group may take more units (a Latin word in progress)
  let latin = false;

  const close = () => {
    if (group) tokens.push({ type: 'group', units: group });
    group = null;
    latin = false;
  };
  const start = (units: string[]) => {
    close();
    group = [...pendingOpen, ...units];
    pendingOpen = [];
  };

  const pieces = by === 'word' ? wordPieces(text, useSegmenter) : graphemes(text, useSegmenter);

  for (const piece of pieces) {
    if (piece === '\n' || piece === '\r\n') {
      close();
      tokens.push({ type: 'break' });
    } else if (SPACE.test(piece)) {
      close();
      const last = tokens[tokens.length - 1];
      if (last?.type === 'space') last.text += piece;
      else tokens.push({ type: 'space', text: piece });
    } else if (CLOSE.test(piece) && group) {
      const g = group as string[];
      // a word unit keeps its punctuation; a character gets it as a unit of its own
      if (by === 'word') g[g.length - 1] += piece;
      else g.push(piece);
    } else if (OPEN.test(piece)) {
      if (latin) close();
      pendingOpen.push(piece);
    } else if (by === 'word' || ALONE.test(piece)) {
      start([piece]);
    } else if (latin && group) {
      (group as string[]).push(piece);
    } else {
      start([piece]);
      latin = true;
    }
  }
  if (pendingOpen.length) start([]);
  close();
  return tokens;
}

function wordPieces(text: string, useSegmenter: boolean): string[] {
  const seg = useSegmenter ? segmenter('word') : undefined;
  if (seg) return Array.from(seg.segment(text), (s) => s.segment);
  return text.split(/(\s+)/).filter(Boolean);
}

/** Number of animated units in a token list. */
export function unitCount(tokens: readonly SplitToken[]): number {
  let n = 0;
  for (const t of tokens) if (t.type === 'group') n += t.units.length;
  return n;
}

/** The plain text of React children: strings and numbers, through arrays and elements. */
export function textOf(node: React.ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node))
    return textOf(node.props.children);
  return '';
}

export type IndexedToken =
  | { type: 'space'; text: string }
  | { type: 'break' }
  | { type: 'group'; units: { text: string; i: number }[] };

/** Tokens with a running unit index, the `--i` each unit animates by. */
export function indexTokens(tokens: readonly SplitToken[]): IndexedToken[] {
  let i = 0;
  return tokens.map((t) =>
    t.type === 'group' ? { type: 'group', units: t.units.map((text) => ({ text, i: i++ })) } : t,
  );
}
