import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { FieldCheck, useFieldControlProps } from '../form-field/form-field-context';
import { LockIcon } from '../icon/icon';

/** 0 = empty, 1 = weak, 2 = fair, 3 = good, 4 = strong. */
export type PasswordStrength = 0 | 1 | 2 | 3 | 4;

/**
 * The default strength rule: any text is weak; 8+ characters mixing lower case with
 * capitals or digits is fair; with both capitals and digits it is good; add a symbol and
 * reach 10 characters for strong.
 */
export function defaultPasswordStrength(pw: string): PasswordStrength {
  if (!pw) return 0;
  let s: PasswordStrength = 1;
  if (pw.length >= 8 && /[a-z]/.test(pw) && /[A-Z0-9]/.test(pw)) s = 2;
  if (s === 2 && /\d/.test(pw) && /[A-Z]/.test(pw)) s = 3;
  if (s === 3 && /[^A-Za-z0-9]/.test(pw) && pw.length >= 10) s = 4;
  return s;
}

export interface PasswordInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'type' | 'size'
> {
  /** Show the 4-segment strength meter under the field. */
  showStrength?: boolean;
  /** Your own strength rule. Defaults to `defaultPasswordStrength`. */
  strength?: (password: string) => PasswordStrength;
  /** Words for strength 0–4. Default: "None", "Weak", "Fair", "Good", "Strong". */
  strengthLabels?: readonly [string, string, string, string, string];
  /** Text before the strength word, punctuation included. Default "Strength: ". */
  strengthTitle?: string;
  /** Warning shown while Caps Lock is on. Default "Caps Lock is on". */
  capsLockLabel?: string;
  /** Accessible name of the eye toggle. Default "Show password". */
  toggleLabel?: string;
  /** Lock icon at the start. Defaults to true. */
  icon?: React.ReactNode | boolean;
  /** Start with the password visible. */
  defaultVisible?: boolean;
  /** Class for the field box. */
  className?: string;
}

const TONE = [
  ['var(--color-fg-faint)', 'var(--color-gold)'],
  ['var(--color-danger)', 'var(--aui-tone-danger)'],
  ['var(--color-warning)', 'var(--aui-tone-warning)'],
  ['var(--color-ink)', 'var(--color-gold)'],
  ['var(--color-success)', 'var(--aui-tone-success)'],
] as const;

const CapsIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeLinejoin="round"
    aria-hidden="true"
    {...props}
  >
    <path d="M12 4l7 8h-4v6H9v-6H5z" />
  </svg>
);

/**
 * A password field with an eye toggle (a slash is drawn across the eye while hidden), an
 * optional strength meter, and a Caps Lock warning. With the meter the warning shares
 * its reserved line; without it the warning is an icon inside the field. Either way
 * nothing moves when it appears.
 */
export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  (
    {
      showStrength = false,
      strength = defaultPasswordStrength,
      strengthLabels = ['None', 'Weak', 'Fair', 'Good', 'Strong'],
      strengthTitle = 'Strength: ',
      capsLockLabel = 'Caps Lock is on',
      toggleLabel = 'Show password',
      icon = true,
      defaultVisible = false,
      disabled,
      className,
      value,
      defaultValue,
      onChange,
      onKeyDown,
      onKeyUp,
      onBlur,
      ...props
    },
    ref,
  ) => {
    const [visible, setVisible] = React.useState(defaultVisible);
    const [caps, setCaps] = React.useState(false);
    const [inner, setInner] = React.useState(String(defaultValue ?? ''));
    const text = value !== undefined ? String(value) : inner;
    const level = showStrength ? strength(text) : 0;
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    const refs = useComposedRefs(ref, inputRef);
    const field = useFieldControlProps(props);
    const capsId = React.useId();

    const readCaps = (e: React.KeyboardEvent) => {
      if (typeof e.getModifierState === 'function') setCaps(e.getModifierState('CapsLock'));
    };

    const capsOn = caps && !disabled;
    const describedBy =
      [field['aria-describedby'], capsOn ? capsId : undefined].filter(Boolean).join(' ') ||
      undefined;

    const box = (
      <div
        data-slot="password-input"
        data-disabled={disabled ? '' : undefined}
        className={cn('aui-field aui-password', className)}
      >
        {icon === true ? <LockIcon aria-hidden="true" /> : icon || null}
        <input
          ref={refs}
          type={visible ? 'text' : 'password'}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          disabled={disabled}
          className="aui-field-input"
          {...props}
          {...field}
          aria-describedby={describedBy}
          value={value}
          defaultValue={value === undefined ? defaultValue : undefined}
          onChange={(e) => {
            if (value === undefined) setInner(e.target.value);
            onChange?.(e);
          }}
          onKeyDown={(e) => {
            readCaps(e);
            onKeyDown?.(e);
          }}
          onKeyUp={(e) => {
            readCaps(e);
            onKeyUp?.(e);
          }}
          onBlur={(e) => {
            setCaps(false);
            onBlur?.(e);
          }}
        />
        {!showStrength ? (
          <CapsIcon
            className="aui-caps-icon"
            data-on={capsOn ? '' : undefined}
            aria-hidden="true"
          />
        ) : null}
        {!showStrength && capsOn ? (
          <span id={capsId} hidden>
            {capsLockLabel}
          </span>
        ) : null}
        <FieldCheck />
        <button
          type="button"
          className="aui-field-btn aui-eye"
          aria-label={toggleLabel}
          aria-pressed={visible}
          disabled={disabled}
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => {
            setVisible((v) => !v);
            inputRef.current?.focus({ preventScroll: true });
          }}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
            <path className="aui-eye-slash" d="M4 4l16 16" pathLength={1} />
          </svg>
        </button>
      </div>
    );

    if (!showStrength) return box;

    return (
      <div data-slot="password-input-meter">
        {box}
        <div className="aui-meter" aria-hidden="true">
          {[1, 2, 3, 4].map((i) => (
            <i
              key={i}
              data-on={i <= level ? '' : undefined}
              style={{ '--aui-meter-color': TONE[level][1] } as React.CSSProperties}
            />
          ))}
        </div>
        <div className="aui-pw-line">
          <span>
            {strengthTitle}
            <b style={{ color: TONE[level][0] }}>{strengthLabels[level]}</b>
          </span>
          <span
            id={capsId}
            className="aui-caps"
            data-on={capsOn ? '' : undefined}
            aria-hidden={!capsOn}
          >
            <CapsIcon />
            {capsLockLabel}
          </span>
        </div>
      </div>
    );
  },
);
PasswordInput.displayName = 'PasswordInput';
