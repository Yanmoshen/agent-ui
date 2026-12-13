/*
 * Pre-rendered textures of PaperGrain, drawn once per page on a canvas and shared by every
 * instance as a blob URL (never redrawn per frame):
 *
 *   grain   a seamless 192 px tile of film grain over a soft paper cloud: each pixel is
 *           white or black with an alpha from the noise, so it reads on light and dark
 *           pages alike under plain blending
 *   flecks  a seamless 384 px alpha mask of short fibres and specks; the CSS fills it with
 *           the theme's gold, so its colour follows the theme
 */
import { context2d } from '../particles/engine';
import { mulberry } from '../lib/timeline';

export const GRAIN_TILE = 192;
export const FLECK_TILE = 384;

const urls = new Map<string, Promise<string | null>>();

function toUrl(c: HTMLCanvasElement): Promise<string | null> {
  return new Promise((ok) => {
    if (typeof c.toBlob !== 'function' || typeof URL.createObjectURL !== 'function') {
      ok(null);
      return;
    }
    try {
      c.toBlob((b) => ok(b ? URL.createObjectURL(b) : null), 'image/png');
    } catch {
      ok(null);
    }
  });
}

function canvas(size: number) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = context2d(c);
  return g ? { c, g } : null;
}

/** Smooth value noise on a wrapped `cells × cells` lattice (seamless over the tile). */
function valueNoise(rand: () => number, cells: number) {
  const lattice = Array.from({ length: cells * cells }, () => rand() * 2 - 1);
  const at = (i: number, j: number) =>
    lattice[((j + cells) % cells) * cells + ((i + cells) % cells)]!;
  const fade = (t: number) => t * t * (3 - 2 * t);
  return (u: number, v: number) => {
    const x = u * cells;
    const y = v * cells;
    const i = Math.floor(x);
    const j = Math.floor(y);
    const fx = fade(x - i);
    const fy = fade(y - j);
    const a = at(i, j) + (at(i + 1, j) - at(i, j)) * fx;
    const b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * fx;
    return a + (b - a) * fy;
  };
}

function drawGrain(seed: number) {
  const cv = canvas(GRAIN_TILE);
  if (!cv) return null;
  const { c, g } = cv;
  const rand = mulberry(seed);
  const cloud = valueNoise(rand, 6);
  const fibre = valueNoise(rand, 16);
  const img = g.createImageData(GRAIN_TILE, GRAIN_TILE);
  const d = img.data;
  for (let y = 0; y < GRAIN_TILE; y++) {
    for (let x = 0; x < GRAIN_TILE; x++) {
      const u = x / GRAIN_TILE;
      const v = y / GRAIN_TILE;
      // film grain: a near-gaussian per pixel (sum of three uniforms)
      const fine = (rand() + rand() + rand() - 1.5) / 1.5;
      // paper: a soft cloud and a finer fibrous mottle under it
      const n = fine * 0.82 + cloud(u, v) * 0.34 + fibre(u, v) * 0.2;
      const k = (y * GRAIN_TILE + x) * 4;
      const a = Math.min(255, Math.round(Math.abs(n) * 150));
      const c0 = n > 0 ? 255 : 0;
      d[k] = c0;
      d[k + 1] = c0;
      d[k + 2] = c0;
      d[k + 3] = a;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

function drawFlecks(seed: number) {
  const cv = canvas(FLECK_TILE);
  if (!cv) return null;
  const { c, g } = cv;
  const rand = mulberry(seed ^ 0x5bd1e995);
  const S = FLECK_TILE;
  g.lineCap = 'round';
  // draw each mark at its place and wrapped copies, so the tile is seamless
  const wrapped = (x: number, y: number, r: number, draw: (ox: number, oy: number) => void) => {
    for (const ox of [-S, 0, S])
      for (const oy of [-S, 0, S])
        if (x + ox > -r && x + ox < S + r && y + oy > -r && y + oy < S + r) draw(ox, oy);
  };
  // fibres: short, gently bent hairs of gold leaf
  for (let i = 0; i < 22; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const len = 6 + rand() * 18;
    const ang = rand() * Math.PI * 2;
    const bend = (rand() - 0.5) * len * 0.9;
    const w = 0.5 + rand() * 0.9;
    const a = 0.35 + rand() * 0.6;
    const dx = Math.cos(ang) * len;
    const dy = Math.sin(ang) * len;
    wrapped(x, y, len + 4, (ox, oy) => {
      g.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x + ox, y + oy);
      g.quadraticCurveTo(
        x + ox + dx / 2 - (dy / len) * bend,
        y + oy + dy / 2 + (dx / len) * bend,
        x + ox + dx,
        y + oy + dy,
      );
      g.stroke();
    });
  }
  // flakes: tiny irregular specks, a few with a bright centre
  for (let i = 0; i < 46; i++) {
    const x = rand() * S;
    const y = rand() * S;
    const r = 0.4 + Math.pow(rand(), 2.4) * 1.9;
    const a = 0.45 + rand() * 0.55;
    wrapped(x, y, r + 2, (ox, oy) => {
      g.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
      g.beginPath();
      g.ellipse(x + ox, y + oy, r, r * (0.55 + rand() * 0.45), rand() * Math.PI, 0, Math.PI * 2);
      g.fill();
    });
  }
  return c;
}

/** The blob URL of a texture (null where canvas is missing, e.g. jsdom or SSR). */
export function grainTexture(kind: 'grain' | 'flecks', seed = 7): Promise<string | null> {
  const key = `${kind}:${seed}`;
  let p = urls.get(key);
  if (!p) {
    const c = kind === 'grain' ? drawGrain(seed) : drawFlecks(seed);
    p = c ? toUrl(c) : Promise.resolve(null);
    urls.set(key, p);
  }
  return p;
}
