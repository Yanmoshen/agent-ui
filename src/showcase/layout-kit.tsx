/*
 * Story helpers for the layout prototypes (not part of the library): the parameter rows
 * under each card (segmented / slider / switch) and the grey code line.
 */
import { cn } from '../lib/cn';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '../components/segmented-control/segmented-control';
import { Slider } from '../components/slider/slider';
import { Switch } from '../components/switch/switch';

export function Controls({ children }: { children: React.ReactNode }) {
  return <div className="mt-[12px] grid gap-[8px]">{children}</div>;
}

export function Ctl({
  label,
  value,
  children,
}: {
  label: string;
  value?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-[28px] min-w-0 items-center gap-[10px] text-[12px] text-fg-muted">
      <span className="w-[52px] flex-none">{label}</span>
      {children}
      {value !== undefined ? (
        <span className="w-[44px] flex-none text-right font-aui-mono text-[11.5px] font-semibold text-ink nums">
          {value}
        </span>
      ) : null}
    </div>
  );
}

export function Seg<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (v: T) => void;
}) {
  return (
    <SegmentedControl
      size="sm"
      aria-label={label}
      value={value}
      onValueChange={(v) => onChange(v as T)}
      className="max-w-full min-w-0 overflow-hidden"
    >
      {options.map(([v, l]) => (
        <SegmentedControlItem key={v} value={v}>
          {l}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}

export function Range({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
}) {
  return (
    <Slider
      className="min-w-[80px] flex-1"
      min={min}
      max={max}
      step={step}
      value={[value]}
      thumbLabels={[label]}
      onValueChange={(v) => onChange(v[0] ?? value)}
    />
  );
}

export function Toggle({
  label,
  checked,
  onChange,
  text,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  text?: string;
}) {
  return (
    <label className="mr-[14px] inline-flex cursor-pointer items-center gap-[7px] text-[12px] text-fg-muted">
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
      {text}
    </label>
  );
}

/** The grey line under each card that shows the call. */
export function Code({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'mt-[10px] rounded-[6px] bg-surface-2 px-[9px] py-[6px] font-aui-mono text-[11.5px]/[1.6] break-words text-fg-muted shadow-inset [&_b]:font-semibold [&_b]:text-ink [&_i]:text-fg [&_i]:not-italic',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** A demo tile: raised white, or foil with `gold`. */
export function Tile({
  gold,
  className,
  style,
  children,
}: {
  gold?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) {
  return (
    <div
      style={style}
      className={cn(
        'relative grid min-w-0 place-items-center rounded-[7px] font-aui-mono text-[11.5px] font-semibold',
        gold
          ? 'bg-foil text-on-gold shadow-[inset_0_1px_0_rgba(255,255,255,.55),0_2px_6px_-2px_rgba(201,148,38,.5)]'
          : 'bg-linear-to-b from-(--aui-pop) to-(--aui-pop-2) text-ink shadow-(--aui-raised)',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** The sunken stage the demos sit on. */
export function StageBox({
  className,
  children,
  style,
}: {
  className?: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <div
      style={style}
      className={cn('relative rounded-[10px] bg-surface-2 shadow-inset', className)}
    >
      {children}
    </div>
  );
}
