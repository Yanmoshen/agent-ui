import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { textOf } from '../entrance/split';
import { clamp, eIO, eOut, lerp } from '../lib/timeline';
import { useMotionGate } from '../use-motion-gate';
import {
  context2d,
  DRAW,
  yieldTask,
  getRampKit,
  mk,
  part,
  pick,
  RAMP,
  rand,
  rnd,
  star,
  TAU,
  wake,
  type Layer,
  type Particle,
} from './engine';
import { mountLayer, useLatest } from './use-layer';

/** Handle for DustText's `actionRef`. */
export interface DustTextActions {
  /** Gather the dust into the text again. */
  replay(): void;
  /** Blow the formed text away now. */
  blow(): void;
}

export interface DustTextProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The text (a string, or inline children whose text is used). */
  children?: React.ReactNode;
  /** Spacing between motes in px, 3 (dense) – 8 (sparse). Default 5. */
  density?: number;
  /** Time to gather, tenths of a second, 6–30. Default 14 (1.4 s). */
  duration?: number;
  /** Strength of the gust that blows the text away, 2–20. Default 9. */
  wind?: number;
  /** How long the formed text stays before the gust, tenths of a second, 0–40. Default 16. */
  hold?: number;
  /** Blow away and gather again forever. Off: the text stays, shimmering. Default true. */
  loop?: boolean;
  /** Change to gather again. */
  playKey?: React.Key;
  /** Receives `{ replay, blow }`. */
  actionRef?: React.Ref<DustTextActions>;
  /** Called each time the text has formed (at once under reduced motion). */
  onComplete?: () => void;
  /** Paint the dark stage behind the dust. Default true. */
  backdrop?: boolean;
}

interface Cfg {
  text: string;
  density: number;
  duration: number;
  wind: number;
  hold: number;
  loop: boolean;
  onComplete?: () => void;
}

const FONT = (s: number) => `800 ${s}px Inter, "PingFang SC", "Microsoft YaHei", sans-serif`;

/* how a gathered mote draws: a streak while flying, a dot (plus a spark in the sweep) at rest */
DRAW.asm = (c, p, _K, L) => {
  const D = L.D,
    s = p.size,
    RK = getRampKit(),
    ci = p.ci as number;
  if (p.mode === 1 || p.mode === 3) {
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > 30) {
      const len = Math.min(28, Math.max(s * 2.2, sp * (p.mode === 3 ? 0.05 : 0.03))),
        cs = p.vx / sp,
        sn = p.vy / sp;
      c.setTransform(cs * D, sn * D, -sn * D, cs * D, p.x * D, p.y * D);
      c.drawImage(RK.streak[ci]!, -len * 0.9, -s * 1.1, len, s * 2.2);
      return;
    }
  }
  c.setTransform(D, 0, 0, D, p.x * D, p.y * D);
  c.drawImage(RK.dot[ci]!, -s, -s, s * 2, s * 2);
  const sh = p.sh as number;
  if (sh > 0.05) {
    const a0 = c.globalAlpha;
    c.globalAlpha = Math.min(1, sh);
    const ss = s * (1.6 + 0.8 * sh);
    c.drawImage(RK.spark, -ss, -ss, ss * 2, ss * 2);
    c.globalAlpha = a0;
  }
};

/** The dust-text controller: gather, shimmer, gust, repeat. */
function createDustText(
  root: HTMLElement,
  canvas: HTMLCanvasElement | null,
  cfg: React.RefObject<Cfg>,
) {
  let lastW = 0;
  const m = mountLayer(root, canvas, { max: 3800, dark: true }, (L) => {
    if (Math.abs(L.w - lastW) > 2) {
      lastW = L.w;
      assemble();
    }
  });
  const asm = m.L;
  lastW = asm.w;
  let phase: 'idle' | 'in' | 'out' = 'idle',
    phaseT = 0,
    sweep: number | null = null,
    acc = 0,
    glowA = 0,
    formedAt = 0,
    told = false;
  let glow: HTMLCanvasElement | null = null,
    cache: HTMLCanvasElement | null = null;

  asm.under = (c, L) => {
    if (glowA > 0.01 && glow) {
      c.setTransform(L.D, 0, 0, L.D, 0, 0);
      c.globalAlpha = glowA;
      c.globalCompositeOperation = 'lighter';
      c.drawImage(glow, 0, 0, L.w, L.h);
      c.globalAlpha = 1;
      c.globalCompositeOperation = 'source-over';
    }
    if (cache) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(cache, 0, 0);
    }
  };
  /*
   * The formed text is baked into one canvas so only the motes in the sweep are drawn each
   * frame. The sample baked every mote in one go once the text had formed, a long task at
   * 4× CPU; here each mote is baked the moment it lands (it does not move again until the
   * gust), into a spare canvas that becomes the cache at the same moment the sample's
   * would. Same pixels, no extra frame.
   */
  let pend: { cv: HTMLCanvasElement; g: CanvasRenderingContext2D } | null = null;
  const startBake = () => {
    pend = null;
    if (!asm.cv) return;
    const cv = mk(asm.cv.width, asm.cv.height, () => {});
    const g = context2d(cv);
    if (!g) return;
    g.globalAlpha = 0.9;
    pend = { cv, g };
  };
  const bakeOne = (p: Particle) => {
    if (!pend) return;
    const sh = p.sh;
    p.sh = 0;
    DRAW.asm!(pend.g, p, undefined as never, asm);
    p.sh = sh;
  };
  /* the soft glow behind the text is blurred in its own task, after the gather has begun */
  let glowTimer = 0;
  const makeGlow = (text: string, fs: number, w: number, h: number) => {
    window.clearTimeout(glowTimer);
    glowTimer = window.setTimeout(() => {
      glow = mk(w, h, (gg) => {
        gg.filter = 'blur(12px)';
        gg.font = FONT(fs);
        gg.textAlign = 'center';
        gg.textBaseline = 'middle';
        const lg = gg.createLinearGradient(w * 0.1, 0, w * 0.9, 0);
        lg.addColorStop(0, '#F9E6AE');
        lg.addColorStop(0.5, '#D9A23A');
        lg.addColorStop(1, '#B9861E');
        gg.fillStyle = lg;
        gg.fillText(text, w / 2, h / 2);
      });
      if (asm.still) asm.draw();
    }, 32);
  };
  const targets = (text: string) => {
    const w = Math.round(asm.w),
      h = Math.round(asm.h);
    let pts: [number, number][] = [];
    if (w <= 0 || h <= 0) return pts;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = context2d(cv, { willReadFrequently: true });
    if (!g) return pts;
    let fs = Math.min(120, h * 0.5);
    g.font = FONT(fs);
    while (g.measureText(text).width > w * 0.88 && fs > 20) {
      fs -= 4;
      g.font = FONT(fs);
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2);
    const d = g.getImageData(0, 0, w, h).data,
      step = cfg.current.density;
    for (let y = 0; y < h; y += step)
      for (let x = 0; x < w; x += step)
        if (d[(y * w + x) * 4 + 3]! > 140)
          pts.push([x + (rand() - 0.5) * step * 0.5, y + (rand() - 0.5) * step * 0.5]);
    // thin out to 3400 at random (the sample spliced one at a time; marking keeps it linear)
    if (pts.length > 3400) {
      const drop = new Uint8Array(pts.length);
      for (let left = pts.length - 3400; left > 0;) {
        const i = (rand() * pts.length) | 0;
        if (!drop[i]) {
          drop[i] = 1;
          left--;
        }
      }
      pts = pts.filter((_, i) => !drop[i]);
    }
    makeGlow(text, fs, w, h);
    return pts;
  };
  const asmUpdate = (p: Particle, dt: number, t: number, L: Layer) => {
    if (p.mode === 3) {
      if (L.t < (p.bAt as number)) {
        p.av = 0.9; // the gust hasn't reached it yet
        p.sh = 0;
        return true;
      }
      p.add = true;
      p.sh = 0;
      p.vx += cfg.current.wind * 28 * (p.wk as number) * dt;
      // turbulence + a little lift
      p.vy +=
        (Math.sin(p.x * 0.03 + t * 2.4 + p.ph) * 110 + Math.cos(p.y * 0.045 - t * 1.9) * 70 - 45) *
        dt;
      p.vx *= Math.exp(-0.5 * dt);
      p.vy *= Math.exp(-1.1 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.ba = (p.ba as number) - dt * (p.fr as number);
      p.av = p.ba;
      return (p.ba as number) > 0 && p.x < L.w + 40 && p.y > -40 && p.y < L.h + 40;
    }
    const k = clamp((p.age - (p.delay as number)) / (p.dur as number));
    if (k <= 0) {
      p.mode = 0;
      p.av = 0;
      return true;
    }
    if (k < 1) {
      // spiral in: the start offset rotates and shrinks to zero
      const q = 1 - eOut(k),
        an = (p.sw as number) * q,
        cs = Math.cos(an),
        sn = Math.sin(an);
      const ox = p.ox as number,
        oy = p.oy as number;
      const nx = (p.tx as number) + (ox * cs - oy * sn) * q,
        ny = (p.ty as number) + (ox * sn + oy * cs) * q;
      if (p.mode === 1 && dt > 0) {
        p.vx = (nx - p.x) / dt;
        p.vy = (ny - p.y) / dt;
      }
      p.x = nx;
      p.y = ny;
      p.mode = 1;
      p.add = true;
      p.sh = 0;
      p.av = 0.35 + 0.65 * k;
      return true;
    }
    const landed = p.mode !== 2;
    p.mode = 2;
    p.add = false;
    p.x = p.tx as number;
    p.y = p.ty as number;
    p.vx = p.vy = 0;
    if (landed) bakeOne(p);
    p.sh = sweep == null ? 0 : Math.exp(-Math.pow(((p.tx as number) - sweep) / 34, 2));
    const sh = p.sh as number;
    p.av = cache
      ? sh > 0.05
        ? 0.25 + 0.75 * sh
        : 0
      : 0.84 + 0.16 * Math.sin(t * 4 + p.ph) + 0.3 * sh;
    return true;
  };
  const avAlpha = (p: Particle) => p.av as number;

  /*
   * Gathering starts in two short tasks rather than one long one: the text is sampled into
   * target points first, the motes are made in the next task.
   */
  let gen = 0;
  function assemble() {
    const my = ++gen;
    phase = 'idle';
    const pts = targets(cfg.current.text || '金');
    yieldTask(() => {
      if (my === gen) spawnMotes(pts);
    });
  }
  function spawnMotes(pts: [number, number][]) {
    asm.ps.length = 0;
    asm.pending.length = 0;
    sweep = null;
    cache = null;
    told = false;
    let fin = 0;
    const dur = cfg.current.duration / 10,
      cx = asm.w / 2,
      cy = asm.h / 2,
      rad = Math.hypot(asm.w, asm.h) * 0.55,
      size = cfg.current.density / 4;
    for (const [tx, ty] of pts) {
      const an = rnd(0, TAU),
        rr = rad * rnd(0.8, 1.15),
        sx = cx + Math.cos(an) * rr,
        sy = cy + Math.sin(an) * rr * 0.7;
      const q = part({
        k: 'asm',
        draw: 'asm',
        x: sx,
        y: sy,
        tx,
        ty,
        ox: sx - tx,
        oy: sy - ty,
        sw: (rand() < 0.5 ? -1 : 1) * rnd(1.1, 2.3),
        delay: (tx / asm.w) * dur * 0.3 + rnd(0, dur * 0.22),
        dur: dur * rnd(0.5, 0.72),
        size: rnd(1.5, 2.6) * size,
        ci: clamp(
          Math.round((tx / asm.w) * (RAMP.length - 1) + rnd(-0.7, 0.7)),
          0,
          RAMP.length - 1,
        ),
        age: 0,
        life: Infinity,
        ph: rnd(0, TAU),
        vx: 0,
        vy: 0,
        mode: 0,
        sh: 0,
        av: 0,
        add: true,
        update: asmUpdate,
        alpha: avAlpha,
      });
      asm.ps.push(q);
      fin = Math.max(fin, (q.delay as number) + (q.dur as number));
    }
    formedAt = fin;
    if (asm.still) {
      for (const p of asm.ps) {
        p.mode = 2;
        p.x = p.tx as number;
        p.y = p.ty as number;
        p.av = 0.92;
        p.add = false;
      }
      glowA = 0.4;
      asm.draw();
      phase = 'idle';
      cfg.current.onComplete?.();
      return;
    }
    startBake();
    phase = 'in';
    phaseT = 0;
    asm.dirty = true;
    wake();
  }
  function blow() {
    if (asm.still) return;
    const t0 = asm.t;
    for (const p of asm.ps)
      if (p.k === 'asm') {
        p.mode = 3;
        p.bAt = t0 + ((p.tx as number) / asm.w) * 0.55 + rand() * 0.18;
        p.ba = rnd(0.9, 1.3);
        p.fr = rnd(0.7, 1.1);
        p.wk = rnd(0.5, 1.5);
        p.vx = rnd(-10, 30);
        p.vy = rnd(-30, 10);
        p.ph = rnd(0, TAU);
      }
    for (let i = 0; i < 14; i++)
      asm.add(
        part({
          k: 'dot',
          streak: true,
          add: true,
          x: rnd(-200, -20),
          y: rnd(10, asm.h - 10),
          vx: rnd(700, 1200),
          vy: rnd(-30, 30),
          g: 0,
          kd: 0.2,
          size: rnd(1, 1.8),
          shade: pick(),
          age: 0,
          life: rnd(0.7, 1.1),
          fade: 0.4,
          a: 0.45,
        }),
      ); // faint gust lines
    phase = 'out';
    phaseT = 0;
    sweep = null;
    cache = null;
    pend = null;
    wake();
  }
  asm.tickers.push({
    active: () => phase !== 'idle',
    fn(dt) {
      phaseT += dt;
      const formed = formedAt,
        c = cfg.current;
      glowA =
        phase === 'in' ? 0.4 * clamp((phaseT - formed * 0.8) / 0.7) : Math.max(0, glowA - dt * 1.2);
      if (phase === 'in') {
        const th = phaseT - formed;
        if (th > 0.1) {
          // a light band sweeps left to right
          const u = ((th - 0.1) % 2.6) / 1.15;
          sweep = u <= 1 ? lerp(-60, asm.w + 60, eIO(u)) : null;
        }
        if (th > 0.05 && !cache && pend) {
          cache = pend.cv;
          pend = null;
        }
        if (th > 0) {
          if (!told) {
            told = true;
            c.onComplete?.();
          }
          acc += 7 * dt;
          while (acc >= 1) {
            acc--;
            const p = asm.ps[(rand() * asm.ps.length) | 0];
            if (p && p.mode === 2)
              asm.spawn(
                star(p.tx as number, p.ty as number, (rnd(4, 8) * c.density) / 4, rnd(0.45, 0.75), {
                  sprite: getRampKit().star,
                }),
              );
          }
        }
        if (c.loop && th > c.hold / 10 + 1.3) blow();
      } else if (phase === 'out' && asm.ps.length === 0 && phaseT > 0.5) {
        phase = 'idle';
        // gather again in a task of its own, not inside this frame
        if (c.loop) yieldTask(assemble);
      }
    },
  });

  return {
    assemble,
    blow,
    gate(inView: boolean, reduced: boolean) {
      const was = asm.still;
      m.gate(inView, reduced);
      if (reduced !== was) assemble();
      else if (inView) wake();
    },
    dispose() {
      window.clearTimeout(glowTimer);
      m.dispose();
    },
  };
}

/**
 * 金粉聚字 — gold dust spirals in from all around and gathers into the text, each mote
 * trailing a little light; the colour deepens from left to right. Once formed, a band of
 * light sweeps across with scattered four-point glints; then a gust blows from the left
 * and the dust swirls away with light trails, and (with `loop`) gathers again. The text
 * itself is in the page once for screen readers; the canvas is decorative. Reduced motion
 * shows the formed text, still.
 */
export const DustText = React.forwardRef<HTMLDivElement, DustTextProps>(
  (
    {
      density = 5,
      duration = 14,
      wind = 9,
      hold = 16,
      loop = true,
      playKey,
      actionRef,
      onComplete,
      backdrop = true,
      className,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const rootRef = React.useRef<HTMLDivElement | null>(null);
    const ref = useComposedRefs<HTMLDivElement | null>(rootRef, forwardedRef);
    const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
    const text = textOf(children);
    const cfg = useLatest<Cfg>({ text, density, duration, wind, hold, loop, onComplete });
    const gate = useMotionGate(rootRef);
    const gateRef = useLatest(gate);
    const ctl = React.useRef<ReturnType<typeof createDustText> | null>(null);

    React.useLayoutEffect(() => {
      const root = rootRef.current;
      if (!root) return;
      const c = createDustText(root, canvasRef.current, cfg);
      ctl.current = c;
      c.gate(gateRef.current.inView, gateRef.current.reduced);
      let live = true;
      const fonts = typeof document !== 'undefined' ? document.fonts?.ready : undefined;
      if (fonts)
        fonts.then(
          () => live && c.assemble(),
          () => live && c.assemble(),
        );
      else c.assemble();
      return () => {
        live = false;
        c.dispose();
        ctl.current = null;
      };
    }, [cfg, gateRef]);

    React.useEffect(() => {
      ctl.current?.gate(gate.inView, gate.reduced);
    }, [gate.inView, gate.reduced]);

    // a new text, density or playKey gathers again (not on mount: the fonts promise does)
    const first = React.useRef(true);
    React.useEffect(() => {
      if (first.current) {
        first.current = false;
        return;
      }
      // its own task: several DustTexts replaying together do not pile into one long task
      const id = window.setTimeout(() => ctl.current?.assemble(), 0);
      return () => window.clearTimeout(id);
    }, [text, density, playKey]);

    React.useImperativeHandle(
      actionRef,
      () => ({ replay: () => ctl.current?.assemble(), blow: () => ctl.current?.blow() }),
      [],
    );

    return (
      <div
        ref={ref}
        className={cn('aui-fx aui-fx-dusttext', backdrop && 'aui-fx-dust-backdrop', className)}
        {...props}
      >
        <span className="aui-fx-sr">{text}</span>
        <canvas ref={canvasRef} className="aui-fx-dust-canvas" aria-hidden="true" />
      </div>
    );
  },
);
DustText.displayName = 'DustText';
