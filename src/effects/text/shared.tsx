/*
 * Shared pieces of the text effects. Every effect renders the same skeleton:
 *
 *   <as class="aui-fx …">            the element the caller asked for (h1, span, p…)
 *     <span class="aui-fx-stack">    an inline grid; every layer sits in the same cell
 *       <span aria-hidden>…</span>   decorative copies of the text (glow, sides, bands)
 *       <span class="aui-fx-face">   the one real, selectable copy screen readers read
 *
 * Numbers arrive as props and reach the CSS as custom properties on the root, so the
 * stylesheet holds no sizes, speeds or colours beyond its defaults.
 */
import * as React from 'react';
import { useComposedRefs } from '../../lib/compose-refs';
import { cn } from '../../lib/cn';

/** Elements a text effect can render as. */
export type TextEffectElement =
  | 'span'
  | 'p'
  | 'div'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'strong'
  | 'em'
  | 'b'
  | 'label'
  | 'figcaption'
  | 'blockquote'
  | 'dt'
  | 'dd'
  | 'li';

export interface TextEffectBaseProps extends Omit<React.HTMLAttributes<HTMLElement>, 'color'> {
  /** The element to render. Default `span`. */
  as?: TextEffectElement;
  /** The text. Keep it to text and inline formatting: decorative layers repeat it. */
  children?: React.ReactNode;
}

/**
 * The library's gold ramps as plain gradients, deepening left to right. Pass one to a
 * `fill` prop to pin it in both themes; by default the effects use a theme-aware ramp
 * (`deep` on the dark page, a ramp shifted one step deeper on the light page so the pale
 * end still reads on #F6F4EF).
 */
export const goldRamps = {
  /** The foil "deep" gradient: #F9E6AE → #8F6410. */
  deep: 'linear-gradient(90deg,#F9E6AE 0%,#EDC765 30%,#D9A23A 60%,#B9861E 82%,#8F6410 100%)',
  /** A paler ramp for light accents on dark surfaces. */
  light: 'linear-gradient(90deg,#FBF0CF 0%,#F6DE9C 30%,#EDC765 60%,#E2B24C 82%,#D9A23A 100%)',
  /** The deep ramp moved one step darker, for gold text on the light page. */
  ink: 'linear-gradient(90deg,#E2B24C 0%,#D2A03A 30%,#B9861E 60%,#9C6E12 82%,#7E5509 100%)',
} as const;

/** Ink colour for text set on a gold surface. */
export const inkOnGold = '#2E1E03';

/** Theme-aware ramps: CSS variables defined in effects.css for light and dark. */
export const themeRamps = {
  deep: 'var(--aui-fx-ramp)',
  light: 'var(--aui-fx-ramp-light)',
} as const;

/** Builds a left-to-right gradient from colour stops (`'#fff'` or `'#fff 30%'`). */
export function rampFrom(stops: readonly string[], angle = 90): string {
  if (stops.length === 0) return themeRamps.deep;
  if (stops.length === 1) return `linear-gradient(${angle}deg, ${stops[0]}, ${stops[0]})`;
  return `linear-gradient(${angle}deg, ${stops.join(', ')})`;
}

/**
 * Unit vector for a CSS-style angle: 0° points up, 90° right, clockwise. A light angle
 * names where the light comes from; the shadow goes the other way.
 */
export function angleVector(deg: number): { x: number; y: number } {
  const r = (deg * Math.PI) / 180;
  const round = (n: number) => Math.round(n * 1000) / 1000 || 0;
  return { x: round(Math.sin(r)), y: round(-Math.cos(r)) };
}

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Custom properties for an inline style; undefined values are left out. */
export function fxVars(
  vars: Record<string, string | number | undefined>,
  style?: React.CSSProperties,
): React.CSSProperties {
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(vars)) if (v !== undefined) out[k] = v;
  return { ...out, ...style } as React.CSSProperties;
}

/** A useId that is safe inside `url(#…)`. */
export function useFxId(prefix: string) {
  const id = React.useId();
  return `${prefix}-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
}

/** Root element plus the layer stack. */
export const FxRoot = React.forwardRef<
  HTMLElement,
  TextEffectBaseProps & {
    fx: string;
    stackClassName?: string;
    stackRef?: React.Ref<HTMLSpanElement>;
    before?: React.ReactNode;
  }
>(({ as, fx, className, stackClassName, stackRef, before, children, ...props }, ref) => {
  const Comp = (as ?? 'span') as React.ElementType;
  return (
    <Comp ref={ref} className={cn('aui-fx', fx, className)} {...props}>
      {before}
      <span ref={stackRef} className={cn('aui-fx-stack', stackClassName)}>
        {children}
      </span>
    </Comp>
  );
});
FxRoot.displayName = 'FxRoot';

/** A decorative copy of the text: hidden from assistive tech, not selectable. */
export function FxLayer({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { ref?: React.Ref<HTMLSpanElement> }) {
  return (
    <span aria-hidden="true" className={cn('aui-fx-layer aui-fx-deco', className)} {...props}>
      {children}
    </span>
  );
}

/** The real text. */
export function FxFace({ className, children, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span className={cn('aui-fx-layer aui-fx-face', className)} {...props}>
      {children}
    </span>
  );
}

/** Forwarded ref plus a local one, for effects that need to observe their root. */
export function useRootRef(forwarded: React.Ref<HTMLElement>) {
  const local = React.useRef<HTMLElement | null>(null);
  const ref = useComposedRefs<HTMLElement | null>(local, forwarded);
  return [local, ref] as const;
}

/** Two event handlers in one. */
export function chain<E>(a: ((e: E) => void) | undefined, b: (e: E) => void) {
  return (e: E) => {
    a?.(e);
    b(e);
  };
}
