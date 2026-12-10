import * as React from 'react';
import { cn } from '../../lib/cn';
import { useKeyedReplay } from '../../lib/use-replay';
import { useFieldControlProps } from '../form-field/form-field-context';

export interface OTPInputProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'defaultValue' | 'onChange'
> {
  /** Number of cells. Defaults to 6. */
  length?: number;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Called with the code when every cell is filled. */
  onComplete?: (code: string) => void;
  /** Which single characters are allowed. Defaults to digits. */
  pattern?: RegExp;
  /** Put a short dash after every N cells (e.g. 3 for "123–456"). */
  groupSize?: number;
  /**
   * `success`: a gold wave runs across the cells. `error`: the cells shake and turn red.
   * Set it after checking the code; set it back to `idle` to let the user retry.
   */
  status?: 'idle' | 'success' | 'error';
  disabled?: boolean;
  autoFocus?: boolean;
  /** Name for a hidden input carrying the code in a form. */
  name?: string;
  /** Accessible name of each cell. Defaults to `Digit ${i + 1} of ${n}`. */
  getCellLabel?: (index: number, length: number) => string;
}

const toCells = (s: string, n: number) => Array.from({ length: n }, (_, i) => s[i] ?? '');

/**
 * A one-time-code input: N cells that auto-advance, go back on Backspace, move with the
 * arrow keys and accept a pasted code (or the browser's one-time-code autofill) in one go.
 * The cells sit in a labelled group, each with its own label.
 */
export const OTPInput = React.forwardRef<HTMLDivElement, OTPInputProps>(
  (
    {
      length = 6,
      value: valueProp,
      defaultValue,
      onValueChange,
      onComplete,
      pattern = /^\d$/,
      groupSize,
      status = 'idle',
      disabled,
      autoFocus,
      name,
      getCellLabel = (i, n) => `Digit ${i + 1} of ${n}`,
      className,
      ...props
    },
    ref,
  ) => {
    const [cells, setCells] = React.useState(() =>
      toCells(valueProp ?? defaultValue ?? '', length),
    );
    // follow a controlled value that changes from outside (e.g. reset to "")
    const [seen, setSeen] = React.useState(valueProp);
    if (valueProp !== seen) {
      setSeen(valueProp);
      if (valueProp !== undefined && valueProp !== cells.join(''))
        setCells(toCells(valueProp, length));
    }
    const inputs = React.useRef<Array<HTMLInputElement | null>>([]);
    const [popToken, pop] = useKeyedReplay();
    const field = useFieldControlProps(props, { group: true });
    const numeric = pattern.test('5') && !pattern.test('a');

    const update = (next: string[]) => {
      const before = cells.join('');
      setCells(next);
      const code = next.join('');
      if (code !== before) onValueChange?.(code);
      if (next.every(Boolean) && code !== before) onComplete?.(code);
    };
    const focusCell = (i: number) => {
      const el = inputs.current[Math.max(0, Math.min(length - 1, i))];
      el?.focus();
      el?.select();
    };
    const fill = (from: number, text: string) => {
      const chars = [...text].filter((c) => pattern.test(c)).slice(0, length - from);
      if (!chars.length) return;
      const next = [...cells];
      chars.forEach((c, k) => {
        next[from + k] = c;
        pop(String(from + k));
      });
      update(next);
      const empty = next.findIndex((c, i) => i >= from + chars.length && !c);
      focusCell(empty < 0 ? Math.min(length - 1, from + chars.length) : empty);
    };

    const items: React.ReactNode[] = [];
    for (let i = 0; i < length; i++) {
      if (groupSize && i > 0 && i % groupSize === 0) {
        items.push(<span key={`sep${i}`} className="aui-otp-sep" aria-hidden="true" />);
      }
      const char = cells[i] ?? '';
      items.push(
        <div
          key={i}
          className="aui-otp-cell"
          data-empty={char ? undefined : ''}
          data-pop={popToken(String(i))}
          style={{ '--aui-i': i } as React.CSSProperties}
        >
          <input
            ref={(el) => {
              inputs.current[i] = el;
            }}
            type="text"
            inputMode={numeric ? 'numeric' : 'text'}
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            spellCheck={false}
            autoCapitalize="off"
            autoFocus={autoFocus && i === 0}
            disabled={disabled}
            aria-label={getCellLabel(i, length)}
            aria-invalid={status === 'error' || field['aria-invalid'] ? true : undefined}
            value={char}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => {
              const v = e.target.value;
              let typed = v;
              if (char && v.length > 1) typed = v.startsWith(char) ? v.slice(1) : v.slice(0, -1);
              if (!typed) {
                const next = [...cells];
                next[i] = '';
                update(next);
              } else fill(i, typed);
            }}
            onPaste={(e) => {
              e.preventDefault();
              fill(i, e.clipboardData.getData('text'));
            }}
            onKeyDown={(e) => {
              if (e.key === 'Backspace') {
                e.preventDefault();
                const next = [...cells];
                if (char) next[i] = '';
                else if (i > 0) {
                  next[i - 1] = '';
                  focusCell(i - 1);
                }
                update(next);
              } else if (e.key === 'Delete') {
                e.preventDefault();
                const next = [...cells];
                next[i] = '';
                update(next);
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                focusCell(i - 1);
              } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                focusCell(i + 1);
              } else if (e.key === 'Home') {
                e.preventDefault();
                focusCell(0);
              } else if (e.key === 'End') {
                e.preventDefault();
                focusCell(length - 1);
              }
            }}
          />
        </div>,
      );
    }

    return (
      <div
        ref={ref}
        role="group"
        data-slot="otp-input"
        data-status={status}
        data-disabled={disabled ? '' : undefined}
        className={cn('aui-otp', className)}
        {...props}
        aria-label={field['aria-label'] ?? (field['aria-labelledby'] ? undefined : 'One-time code')}
        aria-labelledby={field['aria-labelledby']}
        aria-describedby={field['aria-describedby']}
      >
        {items}
        {name ? <input type="hidden" name={name} value={cells.join('')} /> : null}
      </div>
    );
  },
);
OTPInput.displayName = 'OTPInput';
