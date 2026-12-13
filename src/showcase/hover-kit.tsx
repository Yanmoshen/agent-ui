/*
 * Story helpers for the hover effects (not part of the library): a light and a dark stage
 * with room round the effect for its shadow and glow, product cards with painted art, and
 * the three button fills the library uses (solid, soft, text — never a border).
 */
import * as React from 'react';
import dunes from './assets/gilded-dunes.jpg';
import { cn } from '../lib/cn';
import { Stage } from './story-kit';

export { dunes };

/** The effect on a light and a dark stage, centred, with room for shadows and glows. */
export function HoverStages({
  children,
  className,
}: {
  children: (theme: 'light' | 'dark') => React.ReactNode;
  className?: string;
}) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] gap-[16px]">
      {(['light', 'dark'] as const).map((t) => (
        <Stage key={t} theme={t} className="px-[28px] pb-[40px]">
          <div
            className={cn(
              'flex min-h-[240px] flex-1 flex-wrap items-center justify-center gap-[20px]',
              className,
            )}
          >
            {children(t)}
          </div>
        </Stage>
      ))}
    </div>
  );
}

/** Button fills: hierarchy by fill only. */
export const btn = {
  base: 'inline-flex h-[38px] cursor-pointer items-center justify-center gap-[8px] rounded-control border-0 px-[16px] font-aui text-[13.5px] leading-none font-[600] whitespace-nowrap outline-none focus-visible:shadow-[0_0_0_3px_var(--color-focus)] [&_svg]:size-[16px]',
  solid: 'bg-foil text-on-gold shadow-btn [text-shadow:0_1px_0_rgba(255,255,255,.35)]',
  soft: 'bg-soft text-soft-fg inset-shadow-highlight-soft',
  text: 'bg-transparent text-ink',
} as const;

export const cardClass =
  'block w-[220px] rounded-[16px] bg-linear-to-b from-surface to-surface-tint p-[10px] pb-[14px] text-left text-fg no-underline shadow-elev-1 outline-none';

/** Painted product art (no network): a gradient panel with a big glyph. */
export function Art({
  tone = 'gold',
  glyph,
  className,
}: {
  tone?: 'gold' | 'ink' | 'rose' | 'jade';
  glyph: string;
  className?: string;
}) {
  const bg = {
    gold: 'radial-gradient(120% 90% at 30% 20%, #fbf0cf 0%, #edc765 38%, #b9861e 78%, #6f4c08 100%)',
    ink: 'radial-gradient(120% 90% at 70% 20%, #4a4436 0%, #24211b 55%, #0e0d0b 100%)',
    rose: 'radial-gradient(120% 90% at 30% 25%, #fde6d8 0%, #e9a98a 45%, #9c5a3c 100%)',
    jade: 'radial-gradient(120% 90% at 30% 25%, #e3f1e4 0%, #8fc2a0 45%, #2f6b4c 100%)',
  }[tone];
  const fg = tone === 'ink' ? '#edc765' : 'rgba(255, 252, 240, 0.92)';
  return (
    <div
      className={cn('grid h-full w-full place-items-center', className)}
      style={{ background: bg }}
    >
      <span
        className="text-[56px] leading-none font-[850]"
        style={{ color: fg, textShadow: '0 2px 12px rgba(40, 26, 0, 0.35)' }}
      >
        {glyph}
      </span>
    </div>
  );
}

/** A product card's text block. */
export function CardText({ title, meta, price }: { title: string; meta: string; price: string }) {
  return (
    <div className="px-[4px] pt-[10px]">
      <div className="text-[14px] font-[650]">{title}</div>
      <div className="mt-[2px] text-[12px] text-fg-muted">{meta}</div>
      <div className="mt-[8px] text-[15px] font-[750] text-ink nums">{price}</div>
    </div>
  );
}
