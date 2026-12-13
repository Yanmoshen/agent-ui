import * as React from 'react';
import { indexTokens, splitText, textOf } from '../entrance/split';
import { useMotionGate } from '../use-motion-gate';
import { canAnimate, seeded } from './motion';
import {
  TfRoot,
  clampNum,
  useLatest,
  useReplay,
  useRootRef,
  vars,
  type TransformBaseProps,
} from './shared';

/** Order the characters resolve in. */
export type ScrambleOrder = 'ltr' | 'rtl' | 'random' | 'center';
export type ScrambleTrigger = 'mount' | 'inView' | 'hover' | 'manual';

/** Built-in glyph pools for the noise. */
export const GLYPH_POOLS = {
  latin: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#%&*+=<>/?',
  symbols: '!<>-_\\/[]{}=+*^?#~§¤',
  katakana:
    'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン',
  // radicals: the strokes and parts Chinese characters are built from
  cjk: '丶丿乙亅二亠人儿入八冂冖冫几凵刀力勹匕匚十卜卩厂厶又口囗土士夂夕大女子宀寸小尢尸山巛工己巾干幺广廴廾弋弓彐彡彳',
  digits: '0123456789',
  binary: '01',
} as const;
export type GlyphPool = keyof typeof GLYPH_POOLS | 'auto';

export interface ScrambleTextProps extends TransformBaseProps {
  /** The text: a string, or inline children whose text is used. */
  children?: React.ReactNode;
  /** ms from the start until the last character has resolved. Default 1400. */
  duration?: number;
  /** 0–0.9: part of `duration` every character scrambles before the first resolves. Default 0.25. */
  hold?: number;
  /** ms before the scramble starts. Default 0. */
  delay?: number;
  /** Order the characters resolve in. Default `ltr`. */
  order?: ScrambleOrder;
  /** Noise glyph changes per second, per character. Default 22. */
  flickerRate?: number;
  /**
   * Noise glyphs: a built-in pool, your own string, or `auto` (radicals for Chinese,
   * katakana for kana, digits for digits, Latin for the rest). Default `auto`.
   */
  glyphs?: GlyphPool | (string & {});
  /** 0–1: opacity of the unresolved noise. Default 0.55. */
  dim?: number;
  /** ms of the flash as a character resolves. 0 turns it off. Default 560. */
  flash?: number;
  /** When to play. `hover` plays each time the pointer enters. Default `mount`. */
  trigger?: ScrambleTrigger;
  /** Text colour. Default the theme gold. */
  color?: string;
  /** Noise colour. Default the theme accent gold. */
  noiseColor?: string;
  /** Called when every character has resolved. */
  onComplete?: () => void;
}

/** Rank of each of `n` cells in the resolve order (0 resolves first). */
export function scrambleOrder(n: number, order: ScrambleOrder, rand: () => number = Math.random) {
  const idx = Array.from({ length: n }, (_, i) => i);
  if (order === 'rtl') return idx.map((i) => n - 1 - i);
  if (order === 'center') {
    const mid = (n - 1) / 2;
    const byDist = [...idx].sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid) || a - b);
    const rank = Array<number>(n);
    byDist.forEach((cell, r) => (rank[cell] = r));
    return rank;
  }
  if (order === 'random') {
    const perm = [...idx];
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [perm[i], perm[j]] = [perm[j]!, perm[i]!];
    }
    const rank = Array<number>(n);
    perm.forEach((cell, r) => (rank[cell] = r));
    return rank;
  }
  return idx;
}

/** ms after the start at which each rank resolves: `hold` of the time all scramble, then evenly. */
export function resolveTimes(ranks: readonly number[], duration: number, hold = 0.25) {
  const n = ranks.length;
  const h = clampNum(hold, 0, 0.9);
  return ranks.map((r) => duration * (h + (1 - h) * (n > 1 ? r / (n - 1) : 1)));
}

const HAN = /[\p{Script=Han}\p{Script=Hangul}]/u;
const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}]/u;
const DIGIT = /^\p{Nd}$/u;
const LETTER = /\p{L}/u;

/** The pool a character scrambles through; '' for characters that never scramble. */
export function poolFor(ch: string, glyphs: string): string {
  if (!LETTER.test(ch) && !DIGIT.test(ch)) return '';
  if (glyphs !== 'auto')
    return glyphs in GLYPH_POOLS ? GLYPH_POOLS[glyphs as keyof typeof GLYPH_POOLS] : glyphs;
  if (HAN.test(ch)) return GLYPH_POOLS.cjk;
  if (KANA.test(ch)) return GLYPH_POOLS.katakana;
  if (DIGIT.test(ch)) return GLYPH_POOLS.digits;
  return GLYPH_POOLS.latin;
}

/** Glyphs a cell strip holds at most. */
const STRIP_GLYPHS = 12;

/** A cell's own sample of a pool: up to `STRIP_GLYPHS` distinct glyphs, fixed per cell. */
function cellGlyphs(pool: string, i: number): string[] {
  const all = Array.from(pool);
  if (all.length <= STRIP_GLYPHS) return all;
  const rand = seeded(i * 7919 + 13);
  for (let k = all.length - 1; k > 0; k--) {
    const j = Math.floor(rand() * (k + 1));
    [all[k], all[j]] = [all[j]!, all[k]!];
  }
  return all.slice(0, STRIP_GLYPHS);
}

interface Cell {
  el: HTMLElement;
  strip: HTMLElement | null;
  n: number;
  at: number;
  phase: number;
  tick: number;
  done: boolean;
}

/**
 * 乱码解码 — the text resolves out of flickering glyphs into its real characters, left to
 * right (or right to left, from the centre, at random). Unresolved characters flicker in
 * a dimmer gold; each one flashes bright once as it lands, with a small settle. Each cell
 * keeps its final character's width from the start, so nothing shifts. The noise of a
 * cell is a strip of its glyph pool moved by `transform`: a flicker writes one transform
 * per changing cell per frame, never text, so nothing is laid out. Reduced motion shows
 * the text at once; leaving the screen mid-way finishes it.
 */
export const ScrambleText = React.forwardRef<HTMLElement, ScrambleTextProps>(
  (
    {
      duration = 1400,
      hold = 0.25,
      delay = 0,
      order = 'ltr',
      flickerRate = 22,
      glyphs = 'auto',
      dim = 0.55,
      flash = 560,
      trigger = 'mount',
      color,
      noiseColor,
      onComplete,
      playKey,
      actionRef,
      onPointerEnter,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const gate = useMotionGate(rootRef, true);
    const { run, replay } = useReplay(playKey, actionRef);
    const text = textOf(children);
    const tokens = React.useMemo(() => indexTokens(splitText(text, 'char')), [text]);
    // each cell flickers through its own few glyphs of the pool: a short strip paints fast
    const pools = React.useMemo(() => {
      const out: string[][] = [];
      for (const t of tokens)
        if (t.type === 'group')
          for (const u of t.units) out[u.i] = cellGlyphs(poolFor(u.text, glyphs), u.i);
      return out;
    }, [tokens, glyphs]);

    const frame = React.useRef(0);
    const cells = React.useRef<Cell[]>([]);
    const anims = React.useRef<Animation[]>([]);
    const playing = React.useRef(false);
    const done = useLatest(onComplete);
    const opts = useLatest({
      duration,
      hold,
      delay,
      order,
      flickerRate,
      flash,
      running: gate.running,
      reduced: gate.reduced,
    });

    const setNoise = (c: Cell, rand: () => number) => {
      if (!c.strip || c.n === 0) return;
      const k = Math.floor(rand() * c.n);
      c.strip.style.transform = `translate3d(0, ${(-k / c.n) * 100}%, 0)`;
    };

    const stop = React.useCallback(() => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      playing.current = false;
    }, []);

    /** Every cell resolved, no flash. */
    const showFinal = React.useCallback(() => {
      stop();
      for (const a of anims.current) a.cancel();
      anims.current = [];
      for (const c of cells.current) {
        c.done = true;
        c.el.setAttribute('data-r', '');
      }
    }, [stop]);

    const collect = React.useCallback(() => {
      const root = rootRef.current;
      cells.current = root
        ? Array.from(root.querySelectorAll<HTMLElement>('.aui-fx-scr-cell')).map((el) => {
            const strip = el.querySelector<HTMLElement>('.aui-fx-scr-strip');
            return {
              el,
              strip,
              n: Number(el.dataset.n ?? 0),
              at: 0,
              phase: 0,
              tick: -1,
              done: false,
            };
          })
        : [];
      return cells.current;
    }, [rootRef]);

    /** Scrambled and still: the look before an `inView` scramble starts. */
    const showNoise = React.useCallback(() => {
      stop();
      const rand = seeded(7);
      for (const c of collect()) {
        if (c.n === 0) continue;
        c.el.removeAttribute('data-r');
        setNoise(c, rand);
      }
    }, [collect, stop]);

    const play = React.useCallback(() => {
      const o = opts.current;
      stop();
      for (const a of anims.current) a.cancel();
      anims.current = [];
      const list = collect();
      const live = list.filter((c) => c.n > 0);
      if (o.reduced || live.length === 0) {
        showFinal();
        queueMicrotask(() => done.current?.());
        return;
      }
      const rand = seeded((Date.now() & 0xffff) + 1);
      const times = resolveTimes(
        scrambleOrder(live.length, o.order, rand),
        Math.max(1, o.duration),
        o.hold,
      );
      live.forEach((c, i) => {
        c.at = Math.max(0, o.delay) + times[i]!;
        c.phase = rand() * 1000;
        c.tick = -1;
        c.done = false;
        c.el.removeAttribute('data-r');
        setNoise(c, rand);
      });
      for (const c of list) if (c.n === 0) c.el.setAttribute('data-r', '');
      playing.current = true;
      let t0 = -1;
      const step = (t: number) => {
        if (t0 < 0) t0 = t;
        const e = t - t0;
        const per = 1000 / Math.max(1, opts.current.flickerRate);
        let left = 0;
        for (const c of live) {
          if (c.done) continue;
          if (e >= c.at) {
            c.done = true;
            c.el.setAttribute('data-r', '');
            const fl = opts.current.flash;
            const face = c.el.firstElementChild as HTMLElement | null;
            const glow = face?.nextElementSibling as HTMLElement | null;
            if (fl > 0 && canAnimate(face) && glow) {
              anims.current.push(
                face.animate(
                  [
                    { transform: 'translateY(0.06em) scale(1.14)', opacity: 0.4 },
                    { transform: 'translateY(-0.015em) scale(0.98)', opacity: 1, offset: 0.4 },
                    { transform: 'none', opacity: 1 },
                  ],
                  { duration: fl * 0.7, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
                ),
                glow.animate(
                  [
                    { opacity: 0, transform: 'scale(1.18)' },
                    { opacity: 1, transform: 'scale(1.04)', offset: 0.18 },
                    { opacity: 0, transform: 'none' },
                  ],
                  { duration: fl, easing: 'ease-out' },
                ),
              );
            }
            continue;
          }
          left++;
          const k = Math.floor((e + c.phase) / per);
          if (k !== c.tick) {
            c.tick = k;
            setNoise(c, rand);
          }
        }
        if (left) frame.current = requestAnimationFrame(step);
        else {
          frame.current = 0;
          playing.current = false;
          done.current?.();
        }
      };
      frame.current = requestAnimationFrame(step);
    }, [opts, stop, collect, showFinal, done]);

    // first look and replays: before paint, so the final text never flashes
    const started = React.useRef(false);
    React.useLayoutEffect(() => {
      if (run > 0 || trigger === 'mount') {
        started.current = true;
        play();
      } else if (trigger === 'inView' && !started.current) showNoise();
      else {
        collect();
        showFinal();
      }
    }, [run, text, trigger, play, showNoise, showFinal, collect]);

    // inView: play the first time any of it shows
    React.useEffect(() => {
      const el = rootRef.current;
      if (trigger !== 'inView' || started.current || !el) return;
      if (typeof IntersectionObserver === 'undefined') {
        started.current = true;
        play();
        return;
      }
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          started.current = true;
          play();
        }
      });
      io.observe(el);
      return () => io.disconnect();
    }, [trigger, rootRef, play, text]);

    // off-screen or in a hidden tab mid-way: finish at once
    React.useEffect(() => {
      if (!gate.running && playing.current) {
        showFinal();
        done.current?.();
      }
    }, [gate.running, showFinal, done]);

    React.useEffect(
      () => () => {
        cancelAnimationFrame(frame.current);
        for (const a of anims.current) a.cancel();
      },
      [],
    );

    // the visual layers only change with their inputs: a replay re-renders nothing here
    const visual = React.useMemo(
      () => (
        <span className="aui-fx-split" aria-hidden="true">
          {tokens.map((t, k) => {
            if (t.type === 'space') return <React.Fragment key={k}>{t.text}</React.Fragment>;
            if (t.type === 'break') return <br key={k} />;
            return (
              <span key={k} className="aui-fx-g">
                {t.units.map((u) => {
                  const glyphList = pools[u.i] ?? [];
                  return (
                    <span key={u.i} className="aui-fx-scr-cell" data-n={glyphList.length} data-r="">
                      <span className="aui-fx-scr-face">{u.text}</span>
                      <span className="aui-fx-scr-flash">{u.text}</span>
                      {glyphList.length ? (
                        <span className="aui-fx-scr-noise">
                          <span className="aui-fx-scr-strip">{glyphList.join('\n')}</span>
                        </span>
                      ) : null}
                    </span>
                  );
                })}
              </span>
            );
          })}
        </span>
      ),
      [tokens, pools],
    );

    return (
      <TfRoot
        ref={ref}
        fx="aui-fx-scr"
        text={text}
        style={vars(
          {
            '--fx-color': color,
            '--fx-noise': noiseColor,
            '--fx-dim': clampNum(dim, 0, 1),
          },
          style,
        )}
        onPointerEnter={(e) => {
          onPointerEnter?.(e);
          if (trigger === 'hover' && !playing.current) replay();
        }}
        {...props}
      >
        {visual}
      </TfRoot>
    );
  },
);
ScrambleText.displayName = 'ScrambleText';
