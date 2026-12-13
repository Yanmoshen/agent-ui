/*
 * Story helpers for the effects (not part of the library). `FxThemes` shows the same
 * effect on a light and a dark stage at review size; `stageArgTypes` adds the story-only
 * controls for the sample text and its size.
 */
import { RotateCcw } from 'lucide-react';
import * as React from 'react';
import { Button } from '../components/button/button';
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

/** The 重播 button the entrance stories share (the perf script clicks `[data-fx-replay]`). */
export function ReplayButton({ onClick, label = '重播' }: { onClick: () => void; label?: string }) {
  return (
    <Button variant="soft" size="sm" data-fx-replay="" onClick={onClick}>
      <RotateCcw />
      {label}
    </Button>
  );
}

/** Entrance stage args: the same story-only controls, at entrance sizes (36–64 px). */
export const enterArgs: StageArgs = { text: '金色的字逐一入场', fontSize: 52, fontWeight: 750 };

/**
 * An entrance on a light and a dark stage, under a 重播 button. `children` gets the
 * current `playKey`; pass it to the effect so the button replays it.
 */
export function EnterThemes({
  fontSize,
  fontWeight,
  className,
  children,
}: {
  fontSize: number;
  fontWeight: number;
  className?: string;
  children: (playKey: number) => React.ReactNode;
}) {
  const [playKey, setPlayKey] = React.useState(0);
  return (
    <div className="flex flex-col items-start gap-[12px]">
      <ReplayButton onClick={() => setPlayKey((k) => k + 1)} />
      <div className="w-full">
        <FxThemes fontSize={fontSize} fontWeight={fontWeight} className={className}>
          {() => children(playKey)}
        </FxThemes>
      </div>
    </div>
  );
}

/** Examples with a shared 重播 button. */
export function EnterExamples({ children }: { children: (playKey: number) => React.ReactNode }) {
  const [playKey, setPlayKey] = React.useState(0);
  return (
    <div className="flex flex-col items-start gap-[12px]">
      <ReplayButton onClick={() => setPlayKey((k) => k + 1)} />
      <div className="w-full">
        <ExampleThemes>{() => children(playKey)}</ExampleThemes>
      </div>
    </div>
  );
}

/** Controls shared by the one-shot entrances. */
export const oneShotArgTypes = {
  trigger: { control: 'inline-radio', options: ['mount', 'inView', 'manual'] },
  delay: { control: { type: 'range', min: 0, max: 2000, step: 50 } },
  color: { control: 'color' },
  as: { control: false },
  playKey: { control: false },
  actionRef: { control: false },
} as const;

export const splitArgType = { control: 'inline-radio', options: ['char', 'word'] } as const;
export const easingArgType = {
  control: 'select',
  options: ['smooth', 'out', 'inOut', 'back', 'linear'],
} as const;

/** The same scene on a light and a dark stage (particle and story effects). */
export function SceneThemes({
  children,
  className,
}: {
  children: (theme: 'light' | 'dark') => React.ReactNode;
  className?: string;
}) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(420px,100%),1fr))] gap-[16px]">
      {(['light', 'dark'] as const).map((t) => (
        <Stage key={t} theme={t} className={cn('px-[16px] pb-[18px]', className)}>
          {children(t)}
        </Stage>
      ))}
    </div>
  );
}

/** A 重播 button (and optional extra buttons) above light and dark scenes. */
export function SceneReplay({
  onReplay,
  tools,
  children,
}: {
  onReplay?: () => void;
  tools?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-[12px]">
      {onReplay || tools ? (
        <div className="flex flex-wrap items-center gap-[8px]">
          {onReplay ? <ReplayButton onClick={onReplay} /> : null}
          {tools}
        </div>
      ) : null}
      <div className="w-full">{children}</div>
    </div>
  );
}

/** A one-line hint above a pointer effect's stages (move the mouse here, scroll down…). */
export function PointerHint({ children }: { children: React.ReactNode }) {
  return (
    <p className="m-0 mb-[10px] flex items-center gap-[6px] text-[12.5px] text-fg-muted">
      <span aria-hidden="true">👆</span>
      {children}
    </p>
  );
}

export const falloffArgType = {
  control: 'inline-radio',
  options: ['smooth', 'gaussian', 'cosine', 'linear', 'quad'],
} as const;
