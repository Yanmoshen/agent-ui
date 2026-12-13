/*
 * agent-ui/effects/strokes — stroke-order data for about 9,500 Chinese characters, the
 * default `getStrokes` of InkText.
 *
 * The data is split into about 100 chunks by code point. `getStrokes(char)` imports only
 * the chunk that holds `char` (once; later calls reuse it), so an app downloads only the
 * chunks for the characters it actually writes, and none of it until then. No network call
 * besides your own bundle's chunk, no setup.
 *
 * Data: Make Me a Hanzi (https://github.com/skishore/makemeahanzi) via hanzi-writer-data,
 * under the Arphic Public License; the license text ships next to this module
 * (agent-ui/dist/effects/strokes/ARPHICPL.TXT).
 */
import type { StrokeChunk, StrokeData } from './types';

export type { StrokeData } from './types';

/* One lazy import per chunk file; the file name is the chunk's first code point (hex). */
const files = import.meta.glob<{ default: StrokeChunk }>('./data/*.ts');
const chunks = Object.keys(files)
  .map((path) => ({ path, start: parseInt(path.slice(7, -3), 16) }))
  .filter((c) => Number.isFinite(c.start))
  .sort((a, b) => a.start - b.start);

const cache = new Map<string, Promise<StrokeChunk | null>>();

/** The chunk file that would hold `char` (by code point), or null when none could. */
export function strokeChunkOf(char: string): string | null {
  const cp = char.codePointAt(0);
  if (cp === undefined || !chunks.length || cp < chunks[0]!.start) return null;
  let lo = 0,
    hi = chunks.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (chunks[mid]!.start <= cp) lo = mid;
    else hi = mid - 1;
  }
  return chunks[lo]!.path;
}

/** Chunk files imported so far (for tests and size checks). */
export const loadedStrokeChunks = () => [...cache.keys()];

/**
 * Stroke-order data for one character, or null when there is none (rare characters,
 * Latin letters, punctuation). Loads the character's chunk on first use.
 */
export async function getStrokes(char: string): Promise<StrokeData | null> {
  const c = [...char][0];
  if (!c) return null;
  const path = strokeChunkOf(c);
  const load = path ? files[path] : undefined;
  if (!path || !load) return null;
  let p = cache.get(path);
  if (!p) {
    p = load().then(
      (m) => m.default,
      () => {
        cache.delete(path); // a failed download may be retried later
        return null;
      },
    );
    cache.set(path, p);
  }
  const d = (await p)?.[c];
  return d ? { strokes: d.s, medians: d.m } : null;
}
