import * as React from 'react';
import { Units, useSplit } from '../entrance/shared';
import {
  FxFace,
  FxLayer,
  clamp,
  fxVars,
  rampFrom,
  themeRamps,
  useRootRef,
  type TextEffectBaseProps,
} from '../text/shared';
import { falloff, smoothK } from './engine';
import { measureUnits, OPAQUE, r2, usePointerField, type LocalPoint, type UnitBox } from './shared';
import { cn } from '../../lib/cn';

export interface SpotlightTextProps extends TextEffectBaseProps {
  /** Radius of the light's hotspot, px. Default 150. */
  radius?: number;
  /** Brightness of the hotspot and the rims, 0–1.5. Default 1. */
  intensity?: number;
  /** Softness of the hotspot's edge: 0 a crisp disc, 1 all glow. Default 0.6. */
  softness?: number;
  /** How smoothly the light follows the pointer, 0 (at once) – 1 (slow). Default 0.45. */
  smoothing?: number;
  /** Width of the bright rim on the stroke edges facing the light, px. Default 1.2. */
  rimWidth?: number;
  /** Rim brightness, 0–1. Default 0.9. */
  rimIntensity?: number;
  /** Depth of the soft shadow the light casts away from itself, px. Default 4. */
  shadowDepth?: number;
  /** Blur of that shadow, px. Default 6. */
  shadowBlur?: number;
  /** A faint highlight drifts slowly while the pointer is away (a compositor loop). Default false. */
  idleDrift?: boolean;
  /** Seconds for one idle drift across. Default 9. */
  idleSpeed?: number;
  /** Strength of the idle highlight, 0–1. Default 0.35. */
  idleIntensity?: number;
  /** Foil colour stops, left to right. Default the theme's gold ramp. */
  stops?: string[];
  /** Hotspot colour. Default a warm white that suits the theme. */
  highlight?: string;
  /** Rim colour. Default a near-white gold. */
  rimColor?: string;
}

interface State {
  /** Light position (root px) and its target. */
  lx: number;
  ly: number;
  tx: number;
  ty: number;
  /** How lit (0–1) and its target. */
  lit: number;
  litT: number;
  near: boolean;
  placed: boolean;
  /** The stack's offset in the root, and its size. */
  ox: number;
  oy: number;
  w: number;
  h: number;
  boxes: UnitBox[];
  units: HTMLElement[];
  covers: HTMLElement[];
  /** Last written per-unit opacity (skip unchanged writes). */
  last: number[];
}

/**
 * 鼠标光照反光字 — gold foil text under a lamp that follows the pointer: a soft bright
 * hotspot glides over the letters, the stroke edges facing the lamp catch a thin rim of
 * light, and a soft shadow leans away from it. When the pointer leaves, the light fades
 * back to plain foil (and, with `idleDrift`, a faint highlight drifts slowly on the
 * compositor). Only transforms and opacity change per frame; the real text is the foil
 * face, every other layer is `aria-hidden`. Static under reduced motion and on touch-only
 * devices (a resting highlight on the left third).
 */
export const SpotlightText = React.forwardRef<HTMLElement, SpotlightTextProps>(
  (
    {
      as,
      radius = 150,
      intensity = 1,
      softness = 0.6,
      smoothing = 0.45,
      rimWidth = 1.2,
      rimIntensity = 0.9,
      shadowDepth = 4,
      shadowBlur = 6,
      idleDrift = false,
      idleSpeed = 9,
      idleIntensity = 0.35,
      stops,
      highlight,
      rimColor,
      className,
      style,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const stackRef = React.useRef<HTMLSpanElement | null>(null);
    const rimsRef = React.useRef<HTMLSpanElement | null>(null);
    const winRef = React.useRef<HTMLSpanElement | null>(null);
    const glowRef = React.useRef<HTMLSpanElement | null>(null);
    const shadowRef = React.useRef<HTMLSpanElement | null>(null);
    const { text, tokens } = useSplit(children, 'char');
    const R = Math.max(8, radius);
    const cfg = { R, intensity, smoothing, rimWidth, rimIntensity, shadowDepth };
    const cfgRef = React.useRef(cfg);
    React.useLayoutEffect(() => {
      cfgRef.current = cfg;
    });
    const s = React.useRef<State>({
      lx: 0,
      ly: 0,
      tx: 0,
      ty: 0,
      lit: 0,
      litT: 0,
      near: false,
      placed: false,
      ox: 0,
      oy: 0,
      w: 0,
      h: 0,
      boxes: [],
      units: [],
      covers: [],
      last: [],
    });

    const setLitAttr = (on: boolean) => {
      const el = rootRef.current;
      if (!el) return;
      if (on) el.setAttribute('data-lit', '');
      else el.removeAttribute('data-lit');
    };

    /** Writes the current state to the layers. */
    const draw = () => {
      const st = s.current;
      const c = cfgRef.current;
      const win = winRef.current,
        glow = glowRef.current,
        shadow = shadowRef.current;
      const dx = st.lx - st.w / 2,
        dy = st.ly - st.h / 2;
      if (win && glow) {
        win.style.transform = `translate(${r2(dx)}px,${r2(dy)}px)`;
        glow.style.transform = `translate(${r2(-dx)}px,${r2(-dy)}px)`;
        win.style.opacity = String(r2(clamp(st.lit * c.intensity, 0, OPAQUE)));
      }
      if (shadow) {
        // away from the light, longer as it comes closer; straight down at rest
        const len = Math.hypot(dx, dy) || 1;
        const k = st.lit;
        const sx = (-dx / len) * c.shadowDepth * k;
        const sy = (-dy / len) * c.shadowDepth * k + c.shadowDepth * 0.5 * (1 - k);
        shadow.style.transform = `translate(${r2(sx)}px,${r2(sy)}px)`;
      }
      const reach = c.R * 1.25;
      for (let i = 0; i < st.units.length; i++) {
        const b = st.boxes[i];
        const u = st.units[i]!;
        const cover = st.covers[i];
        if (!b || !cover) continue;
        const ux = b.x + b.w / 2 - st.lx,
          uy = b.y + b.h / 2 - st.ly;
        const d = Math.hypot(ux, uy);
        const a = r2(clamp(falloff(d, reach, 'smooth') * st.lit * c.rimIntensity, 0, OPAQUE));
        if (a !== st.last[i]) {
          st.last[i] = a;
          u.style.opacity = String(a);
        }
        if (a > 0) {
          // the cover slides away from the light, baring the edges that face it; right
          // under the lamp every edge is lit about the same, so the rim narrows there
          const near = Math.min(1, d / (Math.max(b.w, b.h) * 0.6 || 1));
          const w = c.rimWidth * near;
          cover.style.transform = `translate(${r2((ux / (d || 1)) * w)}px,${r2((uy / (d || 1)) * w)}px)`;
        }
      }
    };

    const field = usePointerField(rootRef, {
      margin: R * 0.6,
      layoutKey: text,
      measure() {
        const root = rootRef.current,
          stack = stackRef.current,
          rims = rimsRef.current;
        if (!root || !stack || !rims) return;
        const st = s.current;
        st.units = Array.from(rims.querySelectorAll<HTMLElement>('.aui-fx-u'));
        st.covers = st.units.map((u) => u.querySelector<HTMLElement>('.aui-fx-spot-cover')!);
        st.ox = stack.offsetLeft;
        st.oy = stack.offsetTop;
        st.w = stack.offsetWidth;
        st.h = stack.offsetHeight;
        st.boxes = measureUnits(st.units, stack);
        st.last = [];
        // the covers carry the face's ramp, sized to the whole text and placed per unit
        rims.style.setProperty('--fx-sw', `${st.w}px`);
        rims.style.setProperty('--fx-sh', `${st.h}px`);
        st.units.forEach((u, i) => {
          const b = st.boxes[i]!;
          u.style.setProperty('--fx-ux', `${b.x}px`);
          u.style.setProperty('--fx-uy', `${b.y}px`);
        });
        if (!st.placed) {
          st.lx = st.tx = st.w * 0.3;
          st.ly = st.ty = st.h * 0.4;
        }
      },
      move(p: LocalPoint | null) {
        const st = s.current;
        if (p) {
          // root-local to stack-local (offset cached at measure)
          const px = p.x - st.ox,
            py = p.y - st.oy;
          if (!st.placed || !st.near) {
            // a fresh entry starts the light where the pointer is, not where it left
            if (st.lit < 0.05) {
              st.lx = px;
              st.ly = py;
            }
            st.placed = true;
          }
          st.tx = px;
          st.ty = py;
          // outside the text the lamp dims with distance from the box
          const ox = Math.max(0, -px, px - st.w),
            oy = Math.max(0, -py, py - st.h);
          st.litT = falloff(Math.hypot(ox, oy), cfgRef.current.R * 0.6, 'smooth');
          if (!st.near) setLitAttr(true);
          st.near = true;
        } else {
          st.near = false;
          st.litT = 0;
        }
      },
      reset() {
        const st = s.current;
        st.lit = st.litT = 0;
        st.near = false;
        setLitAttr(false);
        draw();
      },
      tick(dt) {
        const st = s.current;
        const k = smoothK(dt, cfgRef.current.smoothing);
        st.lx += (st.tx - st.lx) * k;
        st.ly += (st.ty - st.ly) * k;
        // fade in a touch faster than the light moves, out more slowly
        const kl = smoothK(dt, st.litT > st.lit ? 0.4 : 0.9);
        st.lit += (st.litT - st.lit) * kl;
        const still =
          Math.abs(st.tx - st.lx) < 0.25 &&
          Math.abs(st.ty - st.ly) < 0.25 &&
          Math.abs(st.litT - st.lit) < 0.003;
        if (still) {
          st.lx = st.tx;
          st.ly = st.ty;
          st.lit = st.litT;
        }
        draw();
        if (still && !st.near && st.lit === 0) setLitAttr(false);
        return !still;
      },
    });

    // a prop change redraws once
    React.useEffect(() => {
      field.kick();
    }, [field, R, intensity, rimWidth, rimIntensity, shadowDepth]);

    const soft = clamp(softness, 0, 1);
    const fill = stops?.length ? rampFrom(stops) : themeRamps.deep;
    const Comp = (as ?? 'span') as React.ElementType;
    const still = field.gate.reduced || !field.hover;
    return (
      <Comp
        ref={ref}
        className={cn('aui-fx aui-fx-ptr aui-fx-spot', className)}
        data-idle={idleDrift && !still ? '' : undefined}
        data-static={still ? '' : undefined}
        data-paused={idleDrift && !field.gate.running ? '' : undefined}
        style={fxVars(
          {
            '--fx-fill': fill,
            '--fx-r': `${R}px`,
            // hotspot: a hot core, then the glow; softness widens the glow and dims the core
            '--fx-core': `${r2(8 + (1 - soft) * 40)}%`,
            '--fx-mid': `${r2(30 + (1 - soft) * 40)}%`,
            '--fx-mid-a': r2(0.35 + (1 - soft) * 0.45),
            '--fx-hl': highlight,
            '--fx-rim': rimColor,
            '--fx-sd-blur': `${Math.max(0, shadowBlur)}px`,
            '--fx-sd-depth': `${Math.max(0, shadowDepth)}px`,
            '--fx-idle-speed': `${Math.max(1, idleSpeed)}s`,
            '--fx-idle': r2(clamp(idleIntensity * intensity, 0, 1)),
          },
          style,
        )}
        {...props}
      >
        <span ref={stackRef} className="aui-fx-stack aui-fx-spot-stack">
          <FxLayer ref={shadowRef} className="aui-fx-spot-shadow">
            {children}
          </FxLayer>
          <FxFace className="aui-fx-clip aui-fx-spot-face">{children}</FxFace>
          <FxLayer ref={rimsRef} className="aui-fx-spot-rims">
            <Units tokens={tokens} overlays={['aui-fx-spot-cover']} />
          </FxLayer>
          <FxLayer className="aui-fx-spot-idle">
            <span className="aui-fx-spot-idle-text">{children}</span>
          </FxLayer>
          <FxLayer ref={winRef} className="aui-fx-spot-win">
            <span ref={glowRef} className="aui-fx-spot-glow">
              {children}
            </span>
          </FxLayer>
        </span>
      </Comp>
    );
  },
);
SpotlightText.displayName = 'SpotlightText';
