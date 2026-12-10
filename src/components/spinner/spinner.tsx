import * as React from 'react';
import { cn } from '../../lib/cn';

export type SpinnerVariant = 'ring' | 'dots' | 'bars' | 'hourglass' | 'orbit';
export type SpinnerSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface SpinnerProps extends Omit<React.SVGProps<SVGSVGElement>, 'ref'> {
  /** Accessible label. When omitted the spinner is decorative (aria-hidden). */
  label?: string;
  /**
   * `ring` (default): a gold comet that fades in from its tail. `dots`: three bobbing beads.
   * `bars`: four equaliser bars. `hourglass`: the sand flows down, then the glass flips.
   * `orbit`: two beads circling a centre in opposite directions.
   */
  variant?: SpinnerVariant;
  /**
   * xs 14px, sm 16px (the default), md 20px, lg 28px, xl 40px, or a number of px. A size
   * class in `className` (e.g. `size-5`) also works.
   */
  size?: SpinnerSize | number;
  /** `gold` (default) or `current`: drawn in the current text colour, for solid buttons. */
  tone?: 'gold' | 'current';
}

const PX: Record<SpinnerSize, number> = { xs: 14, sm: 16, md: 20, lg: 28, xl: 40 };
const SIZE_CLASS: Record<SpinnerSize, string> = {
  xs: 'size-[14px]',
  sm: 'size-4',
  md: 'size-5',
  lg: 'size-7',
  xl: 'size-10',
};
/** Ring thickness in px for a given size: 2px at 14px up to 3.5px at 40px. */
const thickness = (px: number) => Math.min(3.5, Math.max(2, 1.5 + px * 0.05));

/**
 * A loading indicator in five styles. Every style is one small SVG animated by CSS
 * (transforms and opacity only); nothing runs in JavaScript. Under reduced motion it holds
 * still and stays readable as "loading".
 */
export const Spinner = React.forwardRef<SVGSVGElement, SpinnerProps>(
  ({ className, style, label, variant = 'ring', size, tone = 'gold', ...props }, ref) => {
    const uid = React.useId().replace(/[^\w-]/g, '');
    const named = typeof size === 'string' ? size : undefined;
    const px = typeof size === 'number' ? size : PX[named ?? 'sm'];
    return (
      <svg
        ref={ref}
        viewBox="0 0 24 24"
        fill="none"
        role={label ? 'img' : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
        focusable="false"
        data-variant={variant}
        data-tone={tone}
        className={cn('aui-spinner size-4 shrink-0', named && SIZE_CLASS[named], className)}
        style={typeof size === 'number' ? { width: size, height: size, ...style } : style}
        {...props}
      >
        {variant === 'ring' ? <Ring id={uid} t={(thickness(px) * 24) / px} tone={tone} /> : null}
        {variant === 'dots' ? <Dots id={uid} tone={tone} /> : null}
        {variant === 'bars' ? <Bars id={uid} tone={tone} /> : null}
        {variant === 'hourglass' ? <Hourglass id={uid} /> : null}
        {variant === 'orbit' ? <Orbit id={uid} tone={tone} /> : null}
      </svg>
    );
  },
);
Spinner.displayName = 'Spinner';

type Part = { id: string; tone?: 'gold' | 'current' };

/* A comet: two half arcs, each with a linear gradient, so together they read as one conic
   sweep from a clear tail (top, going clockwise) to a deep gold head (back at the top). */
function Ring({ id, t, tone }: Part & { t: number }) {
  const r = 12 - t / 2;
  const cur = tone === 'current';
  const head = cur ? 'currentColor' : '#8f6410';
  const body = cur ? 'currentColor' : '#e8bc55';
  return (
    <>
      <defs>
        <linearGradient id={`${id}a`} gradientUnits="userSpaceOnUse" x1="0" y1="2" x2="0" y2="22">
          <stop offset="0.1" stopColor={body} stopOpacity="0" />
          <stop offset="1" stopColor={body} stopOpacity={cur ? 0.3 : 0.45} />
        </linearGradient>
        <linearGradient id={`${id}b`} gradientUnits="userSpaceOnUse" x1="0" y1="22" x2="0" y2="1">
          <stop offset="0" stopColor={body} stopOpacity={cur ? 0.3 : 0.45} />
          <stop offset="0.55" stopColor={body} stopOpacity={cur ? 0.75 : 1} />
          <stop offset="1" stopColor={head} />
        </linearGradient>
      </defs>
      <path
        className="aui-spinner-arc"
        d={`M12 ${12 - r}A${r} ${r} 0 0 1 12 ${12 + r}`}
        stroke={`url(#${id}a)`}
        strokeWidth={t}
      />
      <path
        className="aui-spinner-arc"
        d={`M12 ${12 + r}A${r} ${r} 0 0 1 12 ${12 - r}`}
        stroke={`url(#${id}b)`}
        strokeWidth={t}
      />
    </>
  );
}

function Bead({ id, tone }: Part) {
  return tone === 'current' ? null : (
    <defs>
      <radialGradient id={id} cx="35%" cy="30%" r="70%">
        <stop offset="0" stopColor="#fff3c9" />
        <stop offset="0.5" stopColor="#e8bc55" />
        <stop offset="1" stopColor="#b8862a" />
      </radialGradient>
    </defs>
  );
}

function Dots({ id, tone }: Part) {
  const fill = tone === 'current' ? 'currentColor' : `url(#${id})`;
  return (
    <>
      <Bead id={id} tone={tone} />
      {[5, 12, 19].map((cx, i) => (
        <circle
          key={cx}
          className="aui-spinner-dot"
          cx={cx}
          cy="15"
          r="2.7"
          fill={fill}
          style={{ animationDelay: `${i * 0.12}s` }}
        />
      ))}
    </>
  );
}

function Bars({ id, tone }: Part) {
  const fill = tone === 'current' ? 'currentColor' : `url(#${id})`;
  return (
    <>
      {tone === 'current' ? null : (
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f3d58a" />
            <stop offset="1" stopColor="#b9861e" />
          </linearGradient>
        </defs>
      )}
      {[4.6, 9.6, 14.6, 19.6].map((x, i) => (
        <rect
          key={x}
          className="aui-spinner-bar"
          x={x - 1.3}
          y="4"
          width="2.6"
          height="16"
          rx="1.3"
          fill={fill}
          style={{ animationDelay: `${i * 0.1}s` }}
        />
      ))}
    </>
  );
}

function Hourglass({ id }: Part) {
  return (
    <g className="aui-spinner-glass">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3d58a" />
          <stop offset="1" stopColor="#c99426" />
        </linearGradient>
      </defs>
      <path
        className="aui-spinner-sand-top"
        fill={`url(#${id})`}
        d="M8.4 5.6h7.2c-.5 1.9-2 3.2-3.6 4.6-1.6-1.4-3.1-2.7-3.6-4.6z"
      />
      <path
        className="aui-spinner-sand-bottom"
        fill={`url(#${id})`}
        d="M7.8 20.2c.7-2.1 2.4-3.4 4.2-3.9 1.8.5 3.5 1.8 4.2 3.9z"
      />
      <path className="aui-spinner-stream" d="M12 10.4v9.4" />
      <path
        className="aui-spinner-frame"
        d="M6 3h12M6 21h12M7.2 3c0 4.3 3.4 6.2 4.8 9-1.4 2.8-4.8 4.7-4.8 9M16.8 3c0 4.3-3.4 6.2-4.8 9 1.4 2.8 4.8 4.7 4.8 9"
      />
    </g>
  );
}

function Orbit({ id, tone }: Part) {
  const fill = tone === 'current' ? 'currentColor' : `url(#${id})`;
  return (
    <>
      <Bead id={id} tone={tone} />
      <circle className="aui-spinner-core" cx="12" cy="12" r="1.8" />
      <g className="aui-spinner-orbit">
        <circle cx="12" cy="3" r="3" fill={fill} />
      </g>
      <g className="aui-spinner-orbit" data-inner="">
        <circle cx="12" cy="7.3" r="2.15" fill={fill} />
      </g>
    </>
  );
}
