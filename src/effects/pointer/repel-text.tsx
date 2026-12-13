import * as React from 'react';
import { EnterRoot, Units, useSplit, vars } from '../entrance/shared';
import type { SplitBy } from '../entrance/split';
import { clamp, useRootRef, type TextEffectBaseProps } from '../text/shared';
import { falloff, springAtRest, stepSpring, type FalloffCurve, type Spring } from './engine';
import { measureUnits, r2, usePointerField, type LocalPoint, type UnitBox } from './shared';

export interface RepelTextProps extends Omit<TextEffectBaseProps, 'color'> {
  /** How far from the pointer characters move away, px. Default 90. */
  radius?: number;
  /** How far the nearest character slides away, px. Default 22. */
  strength?: number;
  /** Spring stiffness: higher snaps back faster. Default 180. */
  stiffness?: number;
  /** Spring damping: lower overshoots more (critical is 2√stiffness). Default 13. */
  damping?: number;
  /** Tilt of a character pushed sideways, degrees at full push. Default 10. */
  rotation?: number;
  /** Shape of the falloff from the pointer to the radius. Default `smooth`. */
  falloff?: FalloffCurve;
  /** A click (or tap) sends a soft shock wave through the text. Default true. */
  clickWave?: boolean;
  /** Push of the shock wave on a character next to the click, px. Default 16. */
  waveStrength?: number;
  /** Speed of the wave front, px per second. Default 700. */
  waveSpeed?: number;
  /** How far the wave reaches, px. Default 320. */
  waveRadius?: number;
  /** Text colour. Default the theme gold. */
  color?: string;
  /** Colour of the wave's ring. Default the theme gold. */
  waveColor?: string;
  /** Move each character (`char`, default) or each word (`word`). */
  split?: SplitBy;
}

interface Wave {
  x: number;
  y: number;
  /** ms since the click. */
  t: number;
  /** Units already pushed. */
  hit: Set<number>;
}

interface State {
  px: number;
  py: number;
  near: boolean;
  boxes: UnitBox[];
  units: HTMLElement[];
  sx: Spring[];
  sy: Spring[];
  last: string[];
  waves: Wave[];
}

/** How far outside the text the wave's ring may show, px. */
const wavePad = (waveStrength: number) => Math.round(Math.abs(waveStrength) + 14);

/** Target offset of a unit pushed away from (px, py): direction × strength × falloff. */
export function repelTarget(
  cx: number,
  cy: number,
  px: number,
  py: number,
  radius: number,
  strength: number,
  curve: FalloffCurve = 'smooth',
): { x: number; y: number } {
  const dx = cx - px,
    dy = cy - py;
  const d = Math.hypot(dx, dy);
  const f = falloff(d, radius, curve);
  if (f === 0) return { x: 0, y: 0 };
  // straight under the pointer there is no direction: push up
  if (d < 1e-3) return { x: 0, y: -strength * f };
  return { x: (dx / d) * strength * f, y: (dy / d) * strength * f };
}

/**
 * 字母避让 — characters slide away from the pointer and spring back with a little
 * overshoot, tilting as they go; a click (a tap on touch screens) sends a soft shock wave
 * out through the line with a faint gold ring. Each character is a damped spring on the
 * shared loop, which stops once all of them are at rest. Split characters are
 * `aria-hidden` next to one readable copy; only transforms change, so the line never
 * reflows. Static under reduced motion.
 */
export const RepelText = React.forwardRef<HTMLElement, RepelTextProps>(
  (
    {
      as,
      radius = 90,
      strength = 22,
      stiffness = 180,
      damping = 13,
      rotation = 10,
      falloff: curve = 'smooth',
      clickWave = true,
      waveStrength = 16,
      waveSpeed = 700,
      waveRadius = 320,
      color,
      waveColor,
      split = 'char',
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const ringRef = React.useRef<HTMLSpanElement | null>(null);
    const { text, tokens } = useSplit(children, split);
    const cfg = {
      radius: Math.max(4, radius),
      strength,
      stiffness: Math.max(1, stiffness),
      damping: Math.max(0, damping),
      rotation,
      curve,
      clickWave,
      waveStrength,
      waveSpeed: Math.max(50, waveSpeed),
      waveRadius: Math.max(10, waveRadius),
    };
    const cfgRef = React.useRef(cfg);
    React.useLayoutEffect(() => {
      cfgRef.current = cfg;
    });
    const s = React.useRef<State>({
      px: 0,
      py: 0,
      near: false,
      boxes: [],
      units: [],
      sx: [],
      sy: [],
      last: [],
      waves: [],
    });

    const write = () => {
      const st = s.current;
      const c = cfgRef.current;
      const norm = Math.max(1, Math.abs(c.strength));
      for (let i = 0; i < st.units.length; i++) {
        const x = st.sx[i]!.x,
          y = st.sy[i]!.x;
        const t =
          Math.abs(x) < 0.01 && Math.abs(y) < 0.01
            ? 'translate(0px,0px) rotate(0deg)'
            : `translate(${r2(x)}px,${r2(y)}px) rotate(${r2(clamp(x / norm, -1.5, 1.5) * c.rotation)}deg)`;
        if (t !== st.last[i]) {
          st.last[i] = t;
          st.units[i]!.style.transform = t;
        }
      }
    };

    const field = usePointerField(rootRef, {
      margin: cfg.radius,
      touch: clickWave,
      layoutKey: `${text}|${split}`,
      measure() {
        const root = rootRef.current;
        if (!root) return;
        const st = s.current;
        st.units = Array.from(root.querySelectorAll<HTMLElement>('.aui-fx-split .aui-fx-u'));
        st.boxes = measureUnits(st.units, root);
        const n = st.units.length;
        if (st.sx.length !== n) {
          st.sx = Array.from({ length: n }, () => ({ x: 0, v: 0 }));
          st.sy = Array.from({ length: n }, () => ({ x: 0, v: 0 }));
        }
        st.last = [];
      },
      move(p: LocalPoint | null) {
        const st = s.current;
        if (p) {
          st.px = p.x;
          st.py = p.y;
          st.near = true;
        } else st.near = false;
      },
      down(p: LocalPoint) {
        const c = cfgRef.current;
        if (!c.clickWave) return;
        const st = s.current;
        st.waves.push({ x: p.x, y: p.y, t: 0, hit: new Set() });
        const ring = ringRef.current;
        if (ring && typeof ring.animate === 'function') {
          // the ring is sized and placed by transform only (no layout per click); its
          // clip box sits wavePad px outside the root
          const pad = wavePad(c.waveStrength);
          const at = `translate(${r2(p.x + pad - c.waveRadius)}px,${r2(p.y + pad - c.waveRadius)}px)`;
          ring.animate(
            [
              { transform: `${at} scale(0.04)`, opacity: 0.6 },
              { transform: `${at} scale(1)`, opacity: 0 },
            ],
            {
              duration: (c.waveRadius / c.waveSpeed) * 1000,
              easing: 'cubic-bezier(0.2, 0.6, 0.35, 1)',
            },
          );
        }
      },
      reset() {
        const st = s.current;
        for (const sp of [...st.sx, ...st.sy]) sp.x = sp.v = 0;
        st.waves = [];
        st.near = false;
        write();
      },
      tick(dt) {
        const st = s.current;
        const c = cfgRef.current;
        // shock waves: a unit gets one outward kick as the front passes it
        for (const w of st.waves) {
          w.t += dt;
          const front = (w.t / 1000) * c.waveSpeed;
          for (let i = 0; i < st.units.length; i++) {
            if (w.hit.has(i)) continue;
            const b = st.boxes[i]!;
            const dx = b.x + b.w / 2 - w.x,
              dy = b.y + b.h / 2 - w.y;
            const d = Math.hypot(dx, dy);
            if (d > front) continue;
            w.hit.add(i);
            const f = falloff(d, c.waveRadius, 'smooth');
            if (f === 0) continue;
            // a velocity kick that peaks near `waveStrength` px for this spring
            const kick = c.waveStrength * f * Math.sqrt(c.stiffness) * 1.6;
            const ux = d < 1e-3 ? 0 : dx / d,
              uy = d < 1e-3 ? -1 : dy / d;
            st.sx[i]!.v += ux * kick;
            st.sy[i]!.v += uy * kick;
          }
        }
        st.waves = st.waves.filter((w) => (w.t / 1000) * c.waveSpeed < c.waveRadius + 40);

        let moving = st.waves.length > 0;
        for (let i = 0; i < st.units.length; i++) {
          const b = st.boxes[i]!;
          const tg = st.near
            ? repelTarget(b.x + b.w / 2, b.y + b.h / 2, st.px, st.py, c.radius, c.strength, c.curve)
            : { x: 0, y: 0 };
          const sx = stepSpring(st.sx[i]!, tg.x, c.stiffness, c.damping, dt);
          const sy = stepSpring(st.sy[i]!, tg.y, c.stiffness, c.damping, dt);
          if (springAtRest(sx, tg.x) && springAtRest(sy, tg.y)) {
            sx.x = tg.x;
            sy.x = tg.y;
            sx.v = sy.v = 0;
          } else moving = true;
        }
        write();
        return moving;
      },
    });

    React.useEffect(() => {
      field.kick();
    }, [field, radius, strength, rotation, curve]);

    return (
      <EnterRoot
        ref={ref}
        as={as}
        fx="aui-fx-ptr aui-fx-repel"
        text={text}
        style={vars(
          {
            '--fx-color': color,
            '--fx-wave': waveColor,
            '--fx-wave-r': `${cfg.waveRadius}px`,
            '--fx-wave-pad': `${wavePad(waveStrength)}px`,
          },
          style,
        )}
        {...props}
      >
        <span className="aui-fx-split" aria-hidden="true">
          <Units tokens={tokens} />
        </span>
        {clickWave ? (
          <span className="aui-fx-repel-wave" aria-hidden="true">
            <span ref={ringRef} className="aui-fx-repel-ring" />
          </span>
        ) : null}
      </EnterRoot>
    );
  },
);
RepelText.displayName = 'RepelText';
