import * as React from 'react';
import { cn } from '../../lib/cn';
import { textOf } from '../entrance/split';
import type { TextEffectElement } from '../text/shared';
import {
  annotateStrokes,
  lineBoxes,
  penStroke,
  shareTime,
  unionBox,
  type AnnotateType,
  type ArrowFrom,
  type PenStroke,
} from './geometry';
import {
  FoilGradient,
  PenPath,
  PlayCanvas,
  StrokeArt,
  clearCanvas,
  geoKey,
  playPens,
  relRects,
  strokesBox,
  useKeyed,
  useLatest,
  useRootRef,
  useStrokeIds,
  useStrokeMeasure,
  useStrokePlay,
  type StrokeActions,
  type StrokeOneShotProps,
  type StrokeTrigger,
} from './shared';

/* ================================================================== group */

interface Member {
  play(): void;
  reset(): void;
}
interface GroupApi {
  register(m: Member): () => void;
  done(m: Member): void;
}
const GroupContext = React.createContext<GroupApi | null>(null);

export interface AnnotateGroupProps extends React.HTMLAttributes<HTMLElement> {
  /** The element to render. Default `div`. */
  as?: TextEffectElement;
  /** `mount`, `inView` (the first time it scrolls into view) or `manual`. Default `mount`. */
  trigger?: Exclude<StrokeTrigger, 'hover'>;
  /** ms between one annotation finishing and the next starting. Default 160. */
  gap?: number;
  /** Change this value to play the sequence again. */
  playKey?: React.Key;
  /** Receives `{ replay }`. */
  actionRef?: React.Ref<StrokeActions>;
  /** Called when the last annotation has finished. */
  onComplete?: () => void;
}

/**
 * Plays the `HandAnnotate`s inside it one after another, in document order, as one hand
 * marking up a page. Their own triggers are ignored; the group's decides.
 */
export const AnnotateGroup = React.forwardRef<HTMLElement, AnnotateGroupProps>(
  (
    { as, trigger = 'mount', gap = 160, playKey, actionRef, onComplete, children, ...props },
    ref,
  ) => {
    const members = React.useRef<Member[]>([]);
    const cursor = React.useRef(-1);
    const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const rootRef = React.useRef<HTMLElement | null>(null);
    const latest = useLatest({ gap, onComplete });

    const play = React.useCallback(() => {
      clearTimeout(timer.current);
      for (const m of members.current) m.reset();
      cursor.current = 0;
      members.current[0]?.play();
    }, []);
    React.useImperativeHandle(actionRef, () => ({ replay: play }), [play]);

    const api = React.useMemo<GroupApi>(
      () => ({
        register(m) {
          members.current.push(m);
          return () => {
            members.current = members.current.filter((x) => x !== m);
          };
        },
        done(m) {
          const i = members.current.indexOf(m);
          if (i < 0 || i !== cursor.current) return;
          const next = members.current[i + 1];
          if (!next) {
            cursor.current = -1;
            latest.current.onComplete?.();
            return;
          }
          cursor.current = i + 1;
          timer.current = setTimeout(() => next.play(), Math.max(0, latest.current.gap));
        },
      }),
      [latest],
    );

    // mount / playKey
    const seen = React.useRef<React.Key | undefined | null>(null);
    React.useEffect(() => {
      if (seen.current === null) {
        seen.current = playKey;
        if (trigger === 'mount') play();
        return;
      }
      if (seen.current !== playKey) {
        seen.current = playKey;
        play();
      }
    }, [playKey, trigger, play]);

    // inView: once
    React.useEffect(() => {
      const el = rootRef.current;
      if (trigger !== 'inView' || !el) return;
      if (typeof IntersectionObserver === 'undefined') {
        play();
        return;
      }
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          play();
        }
      });
      io.observe(el);
      return () => io.disconnect();
    }, [trigger, play]);

    React.useEffect(() => () => clearTimeout(timer.current), []);

    const Comp = (as ?? 'div') as React.ElementType;
    return (
      <GroupContext.Provider value={api}>
        <Comp
          ref={(el: HTMLElement | null) => {
            rootRef.current = el;
            if (typeof ref === 'function') ref(el);
            else if (ref) ref.current = el;
          }}
          {...props}
        >
          {children}
        </Comp>
      </GroupContext.Provider>
    );
  },
);
AnnotateGroup.displayName = 'AnnotateGroup';

/* ================================================================== annotation */

export interface HandAnnotateProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'color'>, StrokeOneShotProps {
  /** The element to render. Default `span`. */
  as?: TextEffectElement;
  /** The mark. Default `circle`. */
  type?: AnnotateType;
  /** 0–3: how loose the hand is. Default 1. */
  roughness?: number;
  /** Times the pen goes round (1–4). Default 2. */
  passes?: number;
  /** Space between the content and the mark, px. Default 6. */
  padding?: number;
  /** Pen width, px. Default 2.4. */
  strokeWidth?: number;
  /** ms for the whole mark, every pass included. Default 800. */
  duration?: number;
  /** ms before it starts. Default 0. */
  delay?: number;
  /** The same seed draws the same marks on every render. Default 1. */
  seed?: number;
  /** `arrow`: the side it comes from. Default `left`. */
  arrowFrom?: ArrowFrom;
  /** 0–1: how much the width swells where the pen slows. Default 0.55. */
  pressure?: number;
  /** 0–1: the bright glow of the pen tip. 0: none. Default 0.6. */
  penGlow?: number;
  /** A flat colour instead of the theme's gold foil. */
  color?: string;
}

interface Geo {
  strokes: PenStroke[];
  w: number;
}

const LINE_TYPES: readonly AnnotateType[] = ['underline', 'strike'];
const FOIL = { x1: 0, y1: 0, x2: 90, y2: 40 };

/**
 * 手绘圈注 — hand-drawn marks round an element: circle, box, underline, strike, bracket,
 * cross or arrow, in gold pen. The pen goes round more than once and never quite closes;
 * the shape comes from a seed, so it is the same on every render and resize. Underline
 * and strike follow the text's lines. The content is untouched; the marks are an
 * `aria-hidden` SVG. Inside an `AnnotateGroup` the marks play one after another.
 */
export const HandAnnotate = React.forwardRef<HTMLElement, HandAnnotateProps>(
  (
    {
      as,
      type = 'circle',
      roughness = 1,
      passes = 2,
      padding = 6,
      strokeWidth = 2.4,
      duration = 800,
      delay = 0,
      seed = 1,
      arrowFrom = 'left',
      pressure = 0.55,
      penGlow = 0.6,
      color,
      trigger,
      playKey,
      actionRef,
      onComplete,
      className,
      children,
      ...props
    },
    forwardedRef,
  ) => {
    const [rootRef, ref] = useRootRef(forwardedRef);
    const contentRef = React.useRef<HTMLSpanElement>(null);
    const artRef = React.useRef<SVGSVGElement>(null);
    const canvasRef = React.useRef<HTMLCanvasElement>(null);
    const u = useStrokeIds();
    const group = React.useContext(GroupContext);
    const [geo, setGeo, geoId] = useKeyed<Geo | null>(null);

    const measure = () => {
      const c = contentRef.current,
        art = artRef.current,
        root = rootRef.current;
      if (!c || !art || !root) return;
      const fs = parseFloat(getComputedStyle(root).fontSize) || 16;
      const lines = lineBoxes(relRects(c, art));
      // the whole content, block children included
      const range = document.createRange();
      range.selectNodeContents(c);
      const o = art.getBoundingClientRect();
      const r =
        typeof range.getBoundingClientRect === 'function' ? range.getBoundingClientRect() : null;
      const box =
        r && (r.width > 0 || r.height > 0)
          ? { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }
          : unionBox(lines);
      const pts = annotateStrokes({
        type,
        box,
        lines: LINE_TYPES.includes(type) ? lines : undefined,
        roughness,
        passes,
        padding,
        seed,
        arrowFrom,
        em: fs,
      });
      const strokes = pts.map((p, i) =>
        penStroke(p, {
          width: strokeWidth,
          pressure,
          seed: seed * 53 + i,
          linger: 0.5,
          taper: 0.65,
          smoothing: 1,
        }),
      );
      setGeo(
        `${geoKey([box.x, box.y, box.w, box.h, fs, ...lines.flatMap((l) => [l.x, l.y, l.w])])}|${type}|${roughness}|${passes}|${padding}|${seed}|${arrowFrom}|${strokeWidth}|${pressure}`,
        strokes.length ? { strokes, w: strokeWidth } : null,
      );
    };
    useStrokeMeasure(rootRef, measure, [
      type,
      roughness,
      passes,
      padding,
      seed,
      arrowFrom,
      strokeWidth,
      pressure,
      textOf(children),
    ]);

    const times = React.useMemo(
      () =>
        geo
          ? shareTime(
              geo.strokes.map((s) => s.duration),
              Math.max(1, duration),
              Math.min(70, duration * 0.05),
              40,
            )
          : [],
      [geo, duration],
    );
    const glow = Math.max(0, Math.min(1, penGlow));
    const box = React.useMemo(() => (geo ? strokesBox(geo.strokes, glow) : null), [geo, glow]);
    const timing = useLatest({ times, delay, glow, color, box });

    const play = (done: () => void) => {
      const t = timing.current;
      if (!geo || !t.box) return null;
      return playPens(
        canvasRef.current,
        rootRef.current,
        t.box,
        geo.strokes,
        t.times,
        { delay: t.delay, glow: t.glow, color: t.color, foil: FOIL },
        done,
      );
    };
    const finalize = () => clearCanvas(canvasRef.current);

    const memberRef = React.useRef<Member | null>(null);
    const done = React.useCallback(() => {
      onComplete?.();
      if (group && memberRef.current) group.done(memberRef.current);
    }, [onComplete, group]);

    const { state, hover, replay, reset } = useStrokePlay({
      rootRef,
      artRef,
      trigger,
      playKey,
      actionRef,
      onComplete: done,
      ready: !!geo,
      geometry: `${geoId}|${duration}|${delay}`,
      play,
      finalize,
      autoStart: !group,
    });

    React.useEffect(() => {
      if (!group) return;
      const m: Member = { play: replay, reset };
      memberRef.current = m;
      return group.register(m);
    }, [group, replay, reset]);

    const paint = color ?? `url(#${u('foil')})`;
    const art = React.useMemo(
      () =>
        geo ? (
          <>
            <defs>
              <FoilGradient id={u('foil')} {...FOIL} />
            </defs>
            {geo.strokes.map((st, i) => (
              <PenPath key={i} st={st} fill={paint} />
            ))}
          </>
        ) : null,
      [geo, paint, u],
    );

    const Comp = (as ?? 'span') as React.ElementType;
    return (
      <Comp
        ref={ref}
        className={cn('aui-fx aui-fx-st aui-fx-st-cv aui-fx-ann', className)}
        data-state={state}
        {...hover}
        {...props}
      >
        <span ref={contentRef} className="aui-fx-st-content">
          {children}
        </span>
        <StrokeArt ref={artRef} className="aui-fx-st-pin">
          {art}
        </StrokeArt>
        <PlayCanvas ref={canvasRef} box={box} />
      </Comp>
    );
  },
);
HandAnnotate.displayName = 'HandAnnotate';
