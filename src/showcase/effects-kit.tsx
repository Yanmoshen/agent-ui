/*
 * Story helpers for the effects (not part of the library). `FxThemes` shows the same
 * effect on a light and a dark stage at review size; `stageArgTypes` adds the story-only
 * controls for the sample text and its size.
 */
import { cn } from '../lib/cn';
import { Stage } from './story-kit';

export interface StageArgs {
  /** Sample text (story only). */
  text: string;
  /** Font size in px (story only). */
  fontSize: number;
  /** Font weight (story only). */
  fontWeight: number;
}

export const stageArgs: StageArgs = { text: '烫金流光', fontSize: 64, fontWeight: 800 };

export const stageArgTypes = {
  text: { control: 'text', table: { category: 'Story' } },
  fontSize: {
    control: { type: 'range', min: 16, max: 160, step: 1 },
    table: { category: 'Story' },
  },
  fontWeight: {
    control: { type: 'range', min: 300, max: 900, step: 100 },
    table: { category: 'Story' },
  },
} as const;

/** A number slider control. */
export const range = (min: number, max: number, step = 1) =>
  ({ control: { type: 'range', min, max, step } }) as const;
export const color = { control: 'color' } as const;

/** The effect on a light and a dark stage, side by side. */
export function FxThemes({
  fontSize,
  fontWeight,
  className,
  children,
}: {
  fontSize: number;
  fontWeight: number;
  className?: string;
  children: () => React.ReactNode;
}) {
  const style = { fontSize, fontWeight, lineHeight: 1.2, letterSpacing: '0.02em' };
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] gap-[16px]">
      {(['light', 'dark'] as const).map((t) => (
        <Stage key={t} theme={t} className={cn('min-h-[200px] px-[28px] pb-[36px]', className)}>
          <div className="flex flex-1 items-center justify-center text-center" style={style}>
            {children()}
          </div>
        </Stage>
      ))}
    </div>
  );
}

/** One labelled example inside an Examples story. */
export function Example({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-[8px]">
      <span className="text-[11px] text-fg-faint">{label}</span>
      {children}
    </div>
  );
}

/** Light and dark columns of examples. */
export function ExampleThemes({ children }: { children: () => React.ReactNode }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] gap-[16px]">
      {(['light', 'dark'] as const).map((t) => (
        <Stage key={t} theme={t} className="gap-[22px] px-[24px] pb-[28px]">
          {children()}
        </Stage>
      ))}
    </div>
  );
}
