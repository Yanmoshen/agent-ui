import * as SliderPrimitive from '@radix-ui/react-slider';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { useControllableState } from '../../lib/use-controllable-state';
import { useFieldControlProps } from '../form-field/form-field-context';

export interface SliderMark {
  value: number;
  /** Text under the tick. Defaults to the formatted value. */
  label?: React.ReactNode;
}

type RootProps = Omit<
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>,
  'value' | 'defaultValue' | 'onValueChange' | 'onValueCommit' | 'orientation' | 'inverted'
>;

export interface SliderProps extends RootProps {
  /** One value for a single thumb, two for a range. */
  value?: number[];
  defaultValue?: number[];
  onValueChange?: (value: number[]) => void;
  /** Called once when a drag or key press ends. */
  onValueCommit?: (value: number[]) => void;
  /**
   * Ticks with labels under the track. Without a `step`, the thumbs snap to the marks
   * (which may be unevenly spaced); with a `step`, the marks are only labels.
   */
  marks?: ReadonlyArray<number | SliderMark>;
  /** Text for a value: shown in the bubble, as tick labels and as aria-valuetext. */
  formatValue?: (value: number) => string;
  /** Accessible names per thumb; useful for ranges ("Lowest price", "Highest price"). */
  thumbLabels?: readonly string[];
}

const THUMB = 20;
/*
 * Radix keeps the thumbs inside the track by shifting each one by
 * half-width × (1 − 2·percent/100). The fill and the ticks use the same offset, so the
 * gold ends exactly under the thumb's centre and each tick sits under its value.
 */
const at = (pct: number) => `calc(${pct}% + ${(THUMB / 2) * (1 - pct / 50)}px)`;

/**
 * Radix Slider with the gold fill from the prototype: one gradient spans the whole track
 * (pale on the left, deep on the right) and is clipped to the selected part, so every
 * spot keeps its own shade and a range shows exactly the shades of the positions it
 * covers. A value bubble shows while dragging, hovering or focused; light flows through
 * the fill only while dragging. Dragging never selects text around it.
 */
export const Slider = React.forwardRef<
  React.ComponentRef<typeof SliderPrimitive.Root>,
  SliderProps
>(
  (
    {
      className,
      value: valueProp,
      defaultValue,
      onValueChange,
      onValueCommit,
      min = 0,
      max = 100,
      step,
      marks,
      formatValue,
      thumbLabels,
      disabled,
      onPointerDown,
      onKeyDown,
      'aria-label': ariaLabel,
      ...props
    },
    ref,
  ) => {
    const [values, setValues] = useControllableState<number[]>({
      value: valueProp,
      defaultValue: defaultValue ?? [min],
      onChange: onValueChange,
    });
    const [dragging, setDragging] = React.useState(false);
    const field = useFieldControlProps({}, { group: true });

    const fmt = React.useCallback(
      (v: number) => (formatValue ? formatValue(v) : String(v)),
      [formatValue],
    );
    const markList = React.useMemo(
      () =>
        (marks ?? [])
          .map((m) => (typeof m === 'number' ? { value: m } : m))
          .sort((a, b) => a.value - b.value),
      [marks],
    );
    const snapToMarks = step === undefined && markList.length > 1;
    const nearestMark = (v: number) =>
      markList.reduce(
        (best, m) => (Math.abs(m.value - v) < Math.abs(best - v) ? m.value : best),
        markList[0]!.value,
      );

    const handleChange = (next: number[]) => setValues(snapToMarks ? next.map(nearestMark) : next);
    const handleCommit = (next: number[]) =>
      onValueCommit?.(snapToMarks ? next.map(nearestMark) : next);

    // With uneven marks, arrow keys walk from mark to mark (Radix would add a tiny step).
    const handleKeyDown = (e: React.KeyboardEvent<HTMLSpanElement>) => {
      onKeyDown?.(e);
      if (e.defaultPrevented || !snapToMarks) return;
      const index = Number((e.target as HTMLElement).getAttribute('data-index') ?? 0);
      const current = values[index];
      if (current === undefined) return;
      const i = markList.findIndex((m) => m.value === nearestMark(current));
      const last = markList.length - 1;
      const move: Record<string, number> = {
        ArrowRight: i + 1,
        ArrowUp: i + 1,
        ArrowLeft: i - 1,
        ArrowDown: i - 1,
        PageUp: i + 2,
        PageDown: i - 2,
        Home: 0,
        End: last,
      };
      const to = move[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const target = markList[Math.max(0, Math.min(last, to))]!.value;
      const next = [...values];
      next[index] = target;
      next.sort((a, b) => a - b);
      setValues(next);
      onValueCommit?.(next);
    };

    /*
     * No text selection while dragging. Radix calls preventDefault on pointerdown itself
     * (it must run first: Radix ignores an event that is already default-prevented), the
     * root has `user-select: none`, and `selectstart` is cancelled below, so labels and
     * values around the slider are never highlighted.
     */
    const rootRef = React.useRef<HTMLSpanElement | null>(null);
    const composedRef = useComposedRefs(ref, rootRef);
    React.useEffect(() => {
      const root = rootRef.current;
      if (!root) return;
      const stop = (e: Event) => e.preventDefault();
      root.addEventListener('selectstart', stop);
      return () => root.removeEventListener('selectstart', stop);
    }, []);

    const handlePointerDown = (e: React.PointerEvent<HTMLSpanElement>) => {
      onPointerDown?.(e);
      if (disabled || e.defaultPrevented) return;
      setDragging(true);
      const end = () => {
        setDragging(false);
        window.removeEventListener('pointerup', end);
        window.removeEventListener('pointercancel', end);
      };
      window.addEventListener('pointerup', end);
      window.addEventListener('pointercancel', end);
    };

    const span = max - min || 1;
    const pct = (v: number) => ((v - min) / span) * 100;
    const range = values.length > 1;
    const style = {
      ...props.style,
      '--aui-a': range ? at(pct(values[0] ?? min)) : '0%',
      '--aui-p': at(pct(values[values.length - 1] ?? min)),
    } as React.CSSProperties;

    return (
      <SliderPrimitive.Root
        ref={composedRef}
        min={min}
        max={max}
        step={snapToMarks ? span / 1000 : (step ?? 1)}
        value={values}
        onValueChange={handleChange}
        onValueCommit={handleCommit}
        disabled={disabled}
        orientation="horizontal"
        data-slot="slider"
        data-dragging={dragging ? '' : undefined}
        data-marks={markList.length ? '' : undefined}
        className={cn('aui-slider', className)}
        {...props}
        style={style}
        onPointerDown={handlePointerDown}
        onKeyDown={handleKeyDown}
      >
        <SliderPrimitive.Track className="aui-slider-track">
          <span className="aui-slider-fill" />
        </SliderPrimitive.Track>
        {values.map((v, i) => (
          <SliderPrimitive.Thumb
            key={i}
            data-index={i}
            className="aui-slider-thumb"
            aria-label={
              thumbLabels?.[i] ??
              (range
                ? `${ariaLabel ? `${ariaLabel} ` : ''}${i === 0 ? 'minimum' : 'maximum'}`
                : ariaLabel)
            }
            aria-labelledby={
              thumbLabels?.[i] || ariaLabel || range ? undefined : field['aria-labelledby']
            }
            aria-describedby={field['aria-describedby']}
            aria-invalid={field['aria-invalid']}
            aria-valuetext={fmt(v)}
          >
            <span className="aui-slider-bubble" aria-hidden="true">
              {fmt(v)}
            </span>
          </SliderPrimitive.Thumb>
        ))}
        {markList.length ? (
          <span className="aui-slider-ticks" aria-hidden="true">
            {markList.map((m) => (
              <span
                key={m.value}
                className="aui-slider-tick"
                data-active={values.includes(m.value) ? '' : undefined}
                style={{ left: at(pct(m.value)) }}
              >
                {m.label ?? fmt(m.value)}
              </span>
            ))}
          </span>
        ) : null}
      </SliderPrimitive.Root>
    );
  },
);
Slider.displayName = 'Slider';
