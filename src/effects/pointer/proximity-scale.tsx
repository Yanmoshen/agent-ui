import * as React from 'react';
import { EnterRoot, Units, useSplit, vars } from '../entrance/shared';
import type { SplitBy } from '../entrance/split';
import { clamp, useRootRef, type TextEffectBaseProps } from '../text/shared';
import { dockShifts, falloff, smoothK, type FalloffCurve } from './engine';
import { measureUnits, OPAQUE, r2, usePointerField, type LocalPoint, type UnitBox } from './shared';

export interface ProximityScaleProps extends Omit<TextEffectBaseProps, 'color'> {
  /** How far from the pointer characters grow, px. Default 110. */
  radius?: number;
  /** Scale of the character right under the pointer. Default 1.7. */
  maxScale?: number;
  /** How far the nearest character rises, em. Default 0.14. */
  lift?: number;
  /** Shape of the falloff from the pointer to the radius. Default `smooth`. */
  falloff?: FalloffCurve;
  /** How smoothly the line follows the pointer, 0 (at once) – 1 (slow). Default 0.3. */
  smoothing?: number;
  /**
   * How much grown characters push their neighbours aside (0 none, they overlap; 1 the full
   * extra width), dock-style. The line itself never reflows. Default 0.85.
   */
  spread?: number;
  /** How much brighter the nearest characters turn, 0–1. Default 1. */
  brighten?: number;
  /** Text colour. Default the theme gold. */
  color?: string;
  /** The brighter gold near the pointer. Default the theme's bright gold. */
  highlightColor?: string;
  /** Grow each character (`char`, default) or each word (`word`). */
  split?: SplitBy;
}

interface State {
  px: number;
  py: number;
  tx: number;
  ty: number;
  /** How present the pointer is (0 away – 1 over the text) and its target. */
  on: number;
  onT: number;
  emPx: number;
  boxes: UnitBox[];
  units: HTMLElement[];
  his: (HTMLElement | null)[];
  /** Units grouped by line: indices, left to right. */
  lines: number[][];
  /** Scratch arrays. */
  f: number[];
  shift: number[];
  last: string[];
}

/**
 * 鼠标附近放大 — characters near the pointer grow like icons in a dock: a smooth falloff
 * around the pointer, the nearest one lifted a little and turned a brighter gold, the
 * neighbours eased aside so nothing overlaps. All of it is transform and opacity on
 * `aria-hidden` split characters: the line never reflows and the box never changes. Eases
 * back to rest when the pointer leaves. Static under reduced motion and on touch-only
 * devices.
 */
export const ProximityScale = React.forwardRef<HTMLElement, ProximityScaleProps>(
  (
    {
      as,
      radius = 110,
      maxScale = 1.7,
      lift = 0.14,
      falloff: curve = 'smooth',
      smoothing = 0.3,
      spread = 0.85,
      brighten = 1,
      color,
      highlightColor,
      split = 'char',
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const { text, tokens } = useSplit(children, split);
    const cfg = {
      radius: Math.max(4, radius),
      maxScale: Math.max(1, maxScale),
      lift,
      curve,
      smoothing,
      spread: clamp(spread, 0, 1),
      brighten: clamp(brighten, 0, 1),
    };
    const cfgRef = React.useRef(cfg);
    React.useLayoutEffect(() => {
      cfgRef.current = cfg;
    });
    const s = React.useRef<State>({
      px: 0,
      py: 0,
      tx: 0,
      ty: 0,
      on: 0,
      onT: 0,
      emPx: 16,
      boxes: [],
      units: [],
      his: [],
      lines: [],
      f: [],
      shift: [],
      last: [],
    });

    const draw = () => {
      const st = s.current;
      const c = cfgRef.current;
      const n = st.units.length;
      for (let i = 0; i < n; i++) {
        const b = st.boxes[i]!;
        const d = Math.hypot(b.x + b.w / 2 - st.px, b.y + b.h / 2 - st.py);
        st.f[i] = falloff(d, c.radius, c.curve) * st.on;
      }
      for (const line of st.lines) {
        const lefts = line.map((i) => st.boxes[i]!.x);
        const widths = line.map((i) => st.boxes[i]!.w);
        const extras = line.map((i) => st.boxes[i]!.w * (c.maxScale - 1) * st.f[i]! * c.spread);
        const sh = dockShifts(lefts, widths, extras, st.px);
        line.forEach((i, k) => (st.shift[i] = sh[k]!));
      }
      const liftPx = c.lift * st.emPx;
      for (let i = 0; i < n; i++) {
        const f = st.f[i]!;
        const sc = 1 + (c.maxScale - 1) * f;
        const t =
          f < 0.0005 && Math.abs(st.shift[i]!) < 0.01
            ? 'translate(0px,0px) scale(1)'
            : `translate(${r2(st.shift[i]!)}px,${r2(-liftPx * f)}px) scale(${Math.round(sc * 1000) / 1000})`;
        if (t !== st.last[i]) {
          st.last[i] = t;
          st.units[i]!.style.transform = t;
          const hi = st.his[i];
          // brighter toward the very nearest: the overlay leans on the top of the curve
          if (hi) hi.style.opacity = String(r2(Math.min(OPAQUE, Math.pow(f, 1.6) * c.brighten)));
        }
      }
    };

    const field = usePointerField(rootRef, {
      margin: cfg.radius * 0.6,
      layoutKey: `${text}|${split}`,
      measure() {
        const root = rootRef.current;
        if (!root) return;
        const st = s.current;
        st.units = Array.from(root.querySelectorAll<HTMLElement>('.aui-fx-split .aui-fx-u'));
        st.his = st.units.map((u) => u.querySelector<HTMLElement>('.aui-fx-px-hi'));
        st.boxes = measureUnits(st.units, root);
        st.emPx = parseFloat(getComputedStyle(root).fontSize) || 16;
        // lines: units sharing a top (within a third of their height), in reading order
        const lines: number[][] = [];
        let top = -Infinity;
        st.boxes.forEach((b, i) => {
          if (Math.abs(b.y - top) > b.h / 3) {
            lines.push([]);
            top = b.y;
          }
          lines[lines.length - 1]!.push(i);
        });
        st.lines = lines;
        st.f = new Array(st.units.length).fill(0);
        st.shift = new Array(st.units.length).fill(0);
        st.last = [];
      },
      move(p: LocalPoint | null) {
        const st = s.current;
        if (p) {
          if (st.on < 0.02) {
            // a fresh entry starts where the pointer is
            st.px = p.x;
            st.py = p.y;
          }
          st.tx = p.x;
          st.ty = p.y;
          st.onT = 1;
        } else st.onT = 0;
      },
      reset() {
        const st = s.current;
        st.on = st.onT = 0;
        draw();
      },
      tick(dt) {
        const st = s.current;
        const k = smoothK(dt, cfgRef.current.smoothing);
        st.px += (st.tx - st.px) * k;
        st.py += (st.ty - st.py) * k;
        st.on += (st.onT - st.on) * smoothK(dt, Math.max(0.15, cfgRef.current.smoothing * 1.4));
        const still =
          Math.abs(st.tx - st.px) < 0.2 &&
          Math.abs(st.ty - st.py) < 0.2 &&
          Math.abs(st.onT - st.on) < 0.002;
        if (still) {
          st.px = st.tx;
          st.py = st.ty;
          st.on = st.onT;
        }
        draw();
        return !still;
      },
    });

    React.useEffect(() => {
      field.kick();
    }, [field, radius, maxScale, lift, curve, spread, brighten]);

    return (
      <EnterRoot
        ref={ref}
        as={as}
        fx="aui-fx-ptr aui-fx-px"
        text={text}
        style={vars({ '--fx-color': color, '--fx-px-hi': highlightColor }, style)}
        {...props}
      >
        <span className="aui-fx-split" aria-hidden="true">
          <Units tokens={tokens} overlays={['aui-fx-px-hi']} />
        </span>
      </EnterRoot>
    );
  },
);
ProximityScale.displayName = 'ProximityScale';
