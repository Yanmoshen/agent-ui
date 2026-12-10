import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { useReplay } from '../../lib/use-replay';
import { useControllableState } from '../../lib/use-controllable-state';
import { FieldCheck, useFieldControlProps } from '../form-field/form-field-context';

export interface NumberInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'value' | 'defaultValue' | 'onChange' | 'size' | 'min' | 'max' | 'step' | 'prefix' | 'type'
> {
  /** The number, or null when empty. */
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  /** Amount per click, arrow key or wheel notch. Defaults to 1. PageUp/PageDown move 10×. */
  step?: number;
  /** Decimal places kept. Defaults to the step's own decimals. */
  precision?: number;
  /** Number → text in the field (e.g. thousands separators). */
  format?: (value: number) => string;
  /** Text typed by the user → number (NaN when it is not one). Pair with `format`. */
  parse?: (text: string) => number;
  /** `split`: − value + (default). `stacked`: value, unit and small ▲▼ at the end. */
  variant?: 'split' | 'stacked';
  /** Unit after the number, e.g. "%". */
  suffix?: React.ReactNode;
  /** Accessible names of the buttons. Default "Decrease" / "Increase". */
  decrementLabel?: string;
  incrementLabel?: string;
  /** Class for the field box. */
  className?: string;
}

const decimals = (n: number) => {
  const s = String(n);
  const i = s.indexOf('.');
  return i < 0 ? 0 : s.length - i - 1;
};

const MinusIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M5 12h14" />
  </svg>
);
const PlusIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M12 5v14M5 12h14" />
  </svg>
);
const UpIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M6 15l6-6 6 6" />
  </svg>
);
const DownIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M6 9l6 6 6-6" />
  </svg>
);

/**
 * A number field with its own − and + (no native spinners). The figure rolls up or down a
 * notch when it changes; holding a button repeats and speeds up; pushing past min or max
 * shakes the field once. Arrow keys, PageUp/PageDown and Home/End step; the wheel changes
 * the value only while the field has focus. The input is an ARIA spinbutton.
 */
export const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(
  (
    {
      value: valueProp,
      defaultValue,
      onValueChange,
      min = -Infinity,
      max = Infinity,
      step = 1,
      precision,
      format,
      parse,
      variant = 'split',
      suffix,
      decrementLabel = 'Decrease',
      incrementLabel = 'Increase',
      disabled,
      readOnly,
      className,
      onKeyDown,
      onBlur,
      ...props
    },
    ref,
  ) => {
    const [value, setValue] = useControllableState<number | null>({
      value: valueProp,
      defaultValue: defaultValue ?? null,
      onChange: onValueChange,
    });
    const places = precision ?? decimals(step);
    const round = React.useCallback((n: number) => Number(n.toFixed(places)), [places]);
    const show = React.useCallback(
      (n: number | null) => (n == null ? '' : format ? format(n) : n.toFixed(places)),
      [format, places],
    );
    const read = (s: string) => (parse ? parse(s) : Number(s.replace(/[\s,]/g, '')));

    const [draft, setDraft] = React.useState<string | null>(null);
    const [roll, setRoll] = React.useState<string | undefined>(undefined);
    const rolls = React.useRef(0);
    const [shake, replayShake] = useReplay();
    const current = React.useRef(value);
    React.useLayoutEffect(() => {
      current.current = value;
    });
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    const refs = useComposedRefs(ref, inputRef);
    const field = useFieldControlProps(props);
    const inputId = field.id ?? props.id;

    const commit = React.useCallback(
      (next: number, dir: number) => {
        current.current = next;
        setValue(next);
        rolls.current += 1;
        setRoll(`${dir > 0 ? 'up' : 'down'}-${rolls.current % 2 ? 'a' : 'b'}`);
      },
      [setValue],
    );

    /** One step in a direction. Returns false (and shakes) when already at the limit. */
    const stepBy = React.useCallback(
      (dir: 1 | -1, times = 1) => {
        if (disabled || readOnly) return false;
        const base = current.current ?? Math.min(Math.max(0, min), max);
        let next = round(base + dir * step * times);
        if (next > max) next = max;
        if (next < min) next = min;
        if (next === base && current.current != null) {
          replayShake();
          return false;
        }
        setDraft(null);
        commit(next, dir);
        return true;
      },
      [disabled, readOnly, min, max, step, round, commit, replayShake],
    );

    // hold to repeat, faster and faster (timers only while the button is held)
    const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
    const stopRepeat = () => clearTimeout(timer.current);
    React.useEffect(() => stopRepeat, []);
    const startRepeat = (dir: 1 | -1) => {
      if (!stepBy(dir)) return;
      let n = 0;
      const rep = () => {
        n += 1;
        if (!stepBy(dir)) return;
        timer.current = setTimeout(rep, Math.max(40, 160 - n * 14));
      };
      timer.current = setTimeout(rep, 380);
    };

    // wheel: only while focused; needs a non-passive listener to stop the page scrolling
    React.useEffect(() => {
      const input = inputRef.current;
      if (!input) return;
      const onWheel = (e: WheelEvent) => {
        if (input.ownerDocument.activeElement !== input || e.deltaY === 0) return;
        e.preventDefault();
        stepBy(e.deltaY < 0 ? 1 : -1);
      };
      input.addEventListener('wheel', onWheel, { passive: false });
      return () => input.removeEventListener('wheel', onWheel);
    }, [stepBy]);

    const commitDraft = () => {
      if (draft == null) return;
      setDraft(null);
      if (!draft.trim()) {
        if (value !== null) setValue(null);
        return;
      }
      const n = read(draft);
      if (Number.isNaN(n)) return;
      const next = round(Math.min(max, Math.max(min, n)));
      if (next !== value) commit(next, next > (value ?? next) ? 1 : -1);
    };

    const atMin = value != null && value <= min;
    const atMax = value != null && value >= max;

    const button = (dir: 1 | -1, label: string, icon: React.ReactNode) => {
      const blocked = dir > 0 ? atMax : atMin;
      return (
        <button
          type="button"
          tabIndex={-1}
          aria-label={label}
          aria-controls={inputId}
          aria-disabled={blocked || disabled || undefined}
          disabled={disabled}
          className="aui-field-btn aui-number-step"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            inputRef.current?.focus({ preventScroll: true });
            if (blocked) {
              replayShake();
              return;
            }
            startRepeat(dir);
          }}
          onPointerUp={stopRepeat}
          onPointerLeave={stopRepeat}
          onPointerCancel={stopRepeat}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              stepBy(dir);
            }
          }}
        >
          {icon}
        </button>
      );
    };

    const finite = (n: number) => (Number.isFinite(n) ? n : undefined);

    return (
      <div
        data-slot="number-input"
        data-variant={variant}
        data-disabled={disabled ? '' : undefined}
        data-aui-shake={shake}
        className={cn('aui-field aui-number', className)}
      >
        {variant === 'split' ? button(-1, decrementLabel, <MinusIcon />) : null}
        <input
          ref={refs}
          type="text"
          role="spinbutton"
          inputMode={places > 0 ? 'decimal' : 'numeric'}
          autoComplete="off"
          spellCheck={false}
          aria-valuenow={value ?? undefined}
          aria-valuemin={finite(min)}
          aria-valuemax={finite(max)}
          aria-valuetext={value == null ? undefined : show(value)}
          disabled={disabled}
          readOnly={readOnly}
          className="aui-field-input aui-number-input"
          data-roll={roll}
          {...props}
          {...field}
          value={draft ?? show(value)}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            onKeyDown?.(e);
            if (e.defaultPrevented) return;
            const keys: Record<string, [1 | -1, number]> = {
              ArrowUp: [1, 1],
              ArrowDown: [-1, 1],
              PageUp: [1, 10],
              PageDown: [-1, 10],
            };
            const k = keys[e.key];
            if (k) {
              e.preventDefault();
              commitDraft();
              stepBy(k[0], k[1]);
            } else if (e.key === 'Home' && Number.isFinite(min)) {
              e.preventDefault();
              if (value !== min) commit(min, -1);
            } else if (e.key === 'End' && Number.isFinite(max)) {
              e.preventDefault();
              if (value !== max) commit(max, 1);
            } else if (e.key === 'Enter') {
              commitDraft();
            }
          }}
          onBlur={(e) => {
            onBlur?.(e);
            commitDraft();
          }}
        />
        {suffix != null ? <span className="aui-number-affix">{suffix}</span> : null}
        <FieldCheck />
        {variant === 'split' ? (
          button(1, incrementLabel, <PlusIcon />)
        ) : (
          <span className="aui-number-stack">
            {button(1, incrementLabel, <UpIcon />)}
            {button(-1, decrementLabel, <DownIcon />)}
          </span>
        )}
      </div>
    );
  },
);
NumberInput.displayName = 'NumberInput';
