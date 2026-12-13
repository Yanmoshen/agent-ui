/** Stroke-order data for one character, in Make Me a Hanzi's 1024-unit box (y points up). */
export interface StrokeData {
  /** One SVG outline per stroke, in writing order. */
  strokes: string[];
  /** The brush path through each stroke: points from start to end. */
  medians: [number, number][][];
}

/** One generated chunk file: character → compact stroke data. */
export type StrokeChunk = Record<string, { s: string[]; m: [number, number][][] }>;
