/*
 * Story helpers for the background and scroll effects (batch 8; not part of the library):
 * a hint line, light and dark stages, hero copy, made-up brand marks for the marquee and
 * layered dune art for the parallax.
 */
import {
  BookOpen,
  Camera,
  Coffee,
  Feather,
  Gem,
  Leaf,
  Mountain,
  Wine,
  type LucideIcon,
} from 'lucide-react';
import * as React from 'react';
import { cn } from '../lib/cn';
import { btn } from './hover-kit';
import { Stage } from './story-kit';

/** A one-line hint above a story. */
export function Hint({ children }: { children: React.ReactNode }) {
  return (
    <p className="m-0 mb-[10px] flex items-center gap-[6px] text-[12.5px] text-fg-muted">
      <span aria-hidden="true" className="text-ink">
        ✦
      </span>
      {children}
    </p>
  );
}

/** The same scene on a light and a dark stage. */
export function AmbientStages({
  children,
  className,
}: {
  children: (theme: 'light' | 'dark') => React.ReactNode;
  className?: string;
}) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(420px,100%),1fr))] gap-[16px]">
      {(['light', 'dark'] as const).map((t) => (
        <Stage key={t} theme={t} className={cn('px-[16px] pb-[20px]', className)}>
          {children(t)}
        </Stage>
      ))}
    </div>
  );
}

/** Hero copy: eyebrow, title, a line and two buttons. */
export function HeroCopy({
  eyebrow = '2026 · 秋季信笺',
  title = '把光，留在纸上',
  body = '手工压印的金箔信笺，每一张都带着细微的纤维与颗粒；在灯下看，金色会慢慢流动。',
  className,
}: {
  eyebrow?: string;
  title?: string;
  body?: string;
  className?: string;
}) {
  return (
    <div className={cn('flex max-w-[440px] flex-col items-start gap-[10px]', className)}>
      <span className="rounded-full bg-soft px-[10px] py-[4px] text-[11.5px] font-[650] text-soft-fg">
        {eyebrow}
      </span>
      <h2 className="m-0 text-[30px] leading-[1.2] font-[800] text-fg">{title}</h2>
      <p className="m-0 text-[13.5px] leading-[1.75] text-fg-muted">{body}</p>
      <div className="mt-[6px] flex gap-[10px]">
        <button type="button" className={`${btn.base} ${btn.solid}`}>
          立即预订
        </button>
        <button type="button" className={`${btn.base} ${btn.soft}`}>
          看看样张
        </button>
      </div>
    </div>
  );
}

/** Made-up brands for the logo marquee. */
export const BRANDS: { name: string; Icon: LucideIcon }[] = [
  { name: '金禾茶舍', Icon: Leaf },
  { name: '云栖书局', Icon: BookOpen },
  { name: '拾光影像', Icon: Camera },
  { name: '青石建筑', Icon: Mountain },
  { name: '鹿鸣酒造', Icon: Wine },
  { name: '白露香氛', Icon: Feather },
  { name: '晨曦咖啡', Icon: Coffee },
  { name: '琢玉工坊', Icon: Gem },
];

/** One brand mark: a gold glyph and a name. */
export function BrandMark({ name, Icon }: { name: string; Icon: LucideIcon }) {
  return (
    <span className="inline-flex items-center gap-[8px] text-[15px] font-[700] tracking-[0.04em] whitespace-nowrap text-fg-muted">
      <span className="grid size-[30px] place-items-center rounded-full bg-soft text-ink">
        <Icon className="size-[16px]" aria-hidden="true" />
      </span>
      {name}
    </span>
  );
}

/** Dune ridge art for parallax layers: one silhouette per layer, in a tone of gold. */
export function Ridge({
  tone,
  d,
  className,
}: {
  tone: 'far' | 'mid' | 'near' | 'front';
  d: string;
  className?: string;
}) {
  const fill = {
    far: 'url(#aui-amb-far)',
    mid: 'url(#aui-amb-mid)',
    near: 'url(#aui-amb-near)',
    front: 'url(#aui-amb-front)',
  }[tone];
  return (
    <svg
      viewBox="0 0 800 300"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn('absolute inset-x-[-6%] bottom-0 h-full w-[112%]', className)}
    >
      <path d={d} fill={fill} />
    </svg>
  );
}

/** Gradients the ridges use (render once per page). */
export function RidgeDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" className="absolute">
      <defs>
        <linearGradient id="aui-amb-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3d58a" />
          <stop offset="1" stopColor="#e2b24c" />
        </linearGradient>
        <linearGradient id="aui-amb-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9a23a" />
          <stop offset="1" stopColor="#b9861e" />
        </linearGradient>
        <linearGradient id="aui-amb-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a8780f" />
          <stop offset="1" stopColor="#6f4c08" />
        </linearGradient>
        <linearGradient id="aui-amb-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4a3406" />
          <stop offset="1" stopColor="#1c1404" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export const RIDGES = {
  far: 'M0 170 C 90 120 170 130 260 150 S 420 100 520 120 S 700 150 800 110 V300 H0 Z',
  mid: 'M0 200 C 120 160 200 190 300 175 S 470 140 560 170 S 720 200 800 165 V300 H0 Z',
  near: 'M0 235 C 110 205 230 240 340 220 S 520 190 620 225 S 740 245 800 215 V300 H0 Z',
  front: 'M0 270 C 140 250 250 280 380 262 S 600 245 700 268 S 780 280 800 262 V300 H0 Z',
};

/** A spacer that asks the reader to scroll. */
export function ScrollCue({
  label = '向下滚动',
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'grid h-[70vh] place-items-center text-[13px] tracking-[0.2em] text-fg-faint',
        className,
      )}
    >
      <span>
        {label} <span aria-hidden="true">↓</span>
      </span>
    </div>
  );
}
