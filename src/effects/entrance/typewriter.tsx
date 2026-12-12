import * as React from 'react';
import { useMotionGate } from '../use-motion-gate';
import { EnterRoot, Units, ms, useEntrance, useRootRef, vars, type OneShotProps } from './shared';
import { indexTokens, splitText, textOf } from './split';
import { typewriterSteps, type TypeStep } from './typewriter-steps';

export type CaretShape = 'bar' | 'block' | 'underline' | 'none';

export interface TypewriterProps extends Omit<OneShotProps, 'delay'> {
  /** ms per character typed. Default 70. */
  speed?: number;
  /** 0–1: each keystroke's wait varies by up to ± this fraction. Default 0.35. */
  jitter?: number;
  /** ms before the first character. Default 0. */
  startDelay?: number;
  /** Caret shape. Default `bar`. */
  caret?: CaretShape;
  /** ms per caret blink (on + off). Default 1000. */
  caretBlink?: number;
  /** Caret colour. Default the theme accent gold. */
  caretColor?: string;
  /** Keep the caret blinking once typing is done. Default true. */
  keepCaret?: boolean;
  /**
   * Type these one after another: type, pause, delete, type the next. Overrides the
   * children as the typed text (screen readers get all of them, once).
   */
  strings?: readonly string[];
  /** With `strings`: start again after the last one. Default true. */
  loop?: boolean;
  /** With `strings`: ms a finished string stays before it is deleted. Default 1400. */
  pause?: number;
  /** With `strings`: ms per character deleted. Default 35. */
  deleteSpeed?: number;
}

interface Spot {
  x: number;
  y: number;
}

/**
 * 打字机 — types the text character by character behind a gold blinking caret; with
 * `strings` it types, pauses, deletes and types the next. Every string is laid out from
 * the start (characters invisible, not absent), so the box never changes size. A step
 * sets one custom property (`--fx-n`, how many characters show) and moves the caret by
 * `transform` to a spot measured once on mount and on resize: no layout while typing.
 * Pauses off-screen and in hidden tabs; under reduced motion the first string shows at
 * once.
 */
export const Typewriter = React.forwardRef<HTMLElement, TypewriterProps>(
  (
    {
      speed = 70,
      jitter = 0.35,
      startDelay = 0,
      caret = 'bar',
      caretBlink = 1000,
      caretColor,
      keepCaret = true,
      strings,
      loop = true,
      pause = 1400,
      deleteSpeed = 35,
      split = 'char',
      color,
      trigger,
      playKey,
      actionRef,
      onComplete,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const childText = textOf(children);
    const list = React.useMemo(
      () => (strings && strings.length ? [...strings] : [childText]),
      // the joined text is the identity of the list
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [strings?.join('\u0000'), childText],
    );
    const layers = React.useMemo(
      () => list.map((s) => indexTokens(splitText(s, split))),
      [list, split],
    );
    const lengths = React.useMemo(
      () =>
        layers.map((tokens) =>
          tokens.reduce((n, t) => n + (t.type === 'group' ? t.units.length : 0), 0),
        ),
      [layers],
    );
    const multi = list.length > 1;
    const looping = multi && loop;

    const gate = useMotionGate(rootRef, true);
    const { state, run, complete } = useEntrance({
      rootRef,
      trigger,
      playKey,
      actionRef,
      onComplete,
      reduced: gate.reduced,
      track: false,
    });

    /* ---------- measuring the caret spots ---------- */
    const layerEls = React.useRef<(HTMLSpanElement | null)[]>([]);
    const caretEl = React.useRef<HTMLSpanElement>(null);
    const spots = React.useRef<Spot[][]>([]);
    const shown = React.useRef({ s: 0, n: 0 });

    const place = React.useCallback((s: number, n: number) => {
      const prev = shown.current;
      const layer = layerEls.current[s];
      if (prev.s !== s) layerEls.current[prev.s]?.style.setProperty('--fx-n', '0');
      layer?.style.setProperty('--fx-n', String(n));
      shown.current = { s, n };
      const spot = spots.current[s]?.[n];
      if (spot && caretEl.current)
        caretEl.current.style.transform = `translate(${spot.x}px, ${spot.y}px)`;
    }, []);

    const measure = React.useCallback(() => {
      const c = caretEl.current;
      let height = 0;
      spots.current = layerEls.current.slice(0, layers.length).map((layer) => {
        const units = layer ? Array.from(layer.querySelectorAll<HTMLElement>('.aui-fx-u')) : [];
        const first = units[0];
        const out: Spot[] = [{ x: first?.offsetLeft ?? 0, y: first?.offsetTop ?? 0 }];
        for (const u of units) {
          out.push({ x: u.offsetLeft + u.offsetWidth, y: u.offsetTop });
          height ||= u.offsetHeight;
        }
        return out;
      });
      if (c && height) c.style.height = `${height}px`;
      place(shown.current.s, shown.current.n);
    }, [layers, place]);

    React.useLayoutEffect(() => {
      measure();
    }, [measure]);

    React.useEffect(() => {
      const el = rootRef.current;
      if (!el) return;
      let width = el.offsetWidth;
      const ro =
        typeof ResizeObserver === 'undefined'
          ? undefined
          : new ResizeObserver(() => {
              if (el.offsetWidth === width) return;
              width = el.offsetWidth;
              measure();
            });
      ro?.observe(el);
      let live = true;
      document.fonts?.ready.then(() => live && measure());
      return () => {
        live = false;
        ro?.disconnect();
      };
    }, [rootRef, measure]);

    /* ---------- the sequence ---------- */
    const runner = React.useRef<{ start(): void; stop(): void } | null>(null);
    const runningRef = React.useRef(gate.running);
    React.useEffect(() => {
      runningRef.current = gate.running;
    });

    React.useEffect(() => {
      const root = rootRef.current;
      const setBusy = (busy: boolean) => root?.toggleAttribute('data-busy', busy);
      if (state === 'idle' || (state === 'play' && !gate.reduced)) place(0, 0);
      if (state !== 'play') return;
      if (gate.reduced) {
        place(0, lengths[0] ?? 0);
        queueMicrotask(complete);
        return;
      }
      const it = typewriterSteps(lengths, {
        speed,
        jitter,
        startDelay,
        pause,
        deleteSpeed,
        loop: looping,
      });
      let pending: TypeStep | null = null;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let finished = false;
      const tick = () => {
        let step = pending;
        if (!step) {
          const r = it.next();
          if (!r.done) step = r.value;
        }
        if (!step) {
          finished = true;
          setBusy(false);
          complete();
          return;
        }
        pending = step;
        setBusy(step.phase === 'type' || step.phase === 'delete');
        const now = step;
        timer = setTimeout(() => {
          pending = null;
          timer = undefined;
          place(now.s, now.n);
          if (now.phase === 'done') {
            finished = true;
            setBusy(false);
            complete();
          } else tick();
        }, now.wait);
      };
      const r = {
        start() {
          if (!timer && !finished) tick();
        },
        stop() {
          clearTimeout(timer);
          timer = undefined;
        },
      };
      runner.current = r;
      if (runningRef.current) r.start();
      return () => {
        r.stop();
        setBusy(false);
        if (runner.current === r) runner.current = null;
      };
      // `run` restarts the sequence on replay
    }, [
      state,
      run,
      gate.reduced,
      lengths,
      speed,
      jitter,
      startDelay,
      pause,
      deleteSpeed,
      looping,
      place,
      complete,
      rootRef,
    ]);

    React.useEffect(() => {
      if (gate.running) runner.current?.start();
      else runner.current?.stop();
    }, [gate.running]);

    const blinking = caret !== 'none' && !(state === 'done' && !keepCaret);
    return (
      <EnterRoot
        ref={ref}
        fx="aui-fx-type"
        text={list.join(' / ')}
        data-state={state}
        data-caret={caret}
        data-caret-off={blinking ? undefined : ''}
        data-paused={blinking && !gate.running ? '' : undefined}
        style={vars(
          {
            '--fx-color': color,
            '--fx-caret': caretColor,
            '--fx-blink': ms(Math.max(100, caretBlink)),
          },
          style,
        )}
        {...props}
      >
        <span className="aui-fx-split aui-fx-type-stack" aria-hidden="true">
          {layers.map((tokens, k) => (
            <span
              key={k}
              ref={(el) => {
                layerEls.current[k] = el;
              }}
              className="aui-fx-type-layer"
            >
              <Units tokens={tokens} />
            </span>
          ))}
          {caret !== 'none' && <span ref={caretEl} className="aui-fx-caret" />}
        </span>
      </EnterRoot>
    );
  },
);
Typewriter.displayName = 'Typewriter';
