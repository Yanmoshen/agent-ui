import * as React from 'react';
import { cn } from '../../lib/cn';
import { useKeyedReplay, useReplay } from '../../lib/use-replay';
import { useControllableState } from '../../lib/use-controllable-state';
import { useFieldControlProps } from '../form-field/form-field-context';
import { Chip, useChipExit } from '../listbox/chip';

export type TagRejectReason = 'duplicate' | 'max' | 'invalid';

export interface TagInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'value' | 'defaultValue' | 'onChange' | 'size' | 'max'
> {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Most tags allowed; past it the field shakes instead of adding. */
  max?: number;
  /** Return false to refuse a tag (the field shakes). */
  validate?: (tag: string, tags: readonly string[]) => boolean;
  /** Told about every refused tag and why, e.g. to show a message. */
  onReject?: (tag: string, reason: TagRejectReason) => void;
  /** Accessible name of a chip's ×. Defaults to `Remove ${tag}`. */
  removeLabel?: (tag: string) => string;
  /** Class for the field box. */
  className?: string;
}

const SPLIT = /[,，\n\r]+/;

/**
 * Free-form tags. Enter or a comma adds one; pasting "a, b, c" or lines adds each.
 * Backspace on an empty input first selects the last tag, a second press deletes it.
 * A duplicate makes the existing tag shake instead of being added; `max` and
 * `validate` refuse with a shake of the field.
 */
export const TagInput = React.forwardRef<HTMLInputElement, TagInputProps>(
  (
    {
      value: valueProp,
      defaultValue,
      onValueChange,
      max = Infinity,
      validate,
      onReject,
      removeLabel = (tag) => `Remove ${tag}`,
      placeholder,
      disabled,
      className,
      onKeyDown,
      onPaste,
      onBlur,
      ...props
    },
    ref,
  ) => {
    const [tags, setTags] = useControllableState({
      value: valueProp,
      defaultValue: defaultValue ?? [],
      onChange: onValueChange,
    });
    const latest = React.useRef(tags);
    React.useLayoutEffect(() => {
      latest.current = tags;
    });
    const [text, setText] = React.useState('');
    const [armed, setArmed] = React.useState(false);
    const [fieldShake, shakeField] = useReplay();
    const [chipShake, shakeChip] = useKeyedReplay();
    const chips = useChipExit(tags);
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    const field = useFieldControlProps(props);

    const add = (raw: string) => {
      const next = [...tags];
      let changed = false;
      for (const part of raw.split(SPLIT)) {
        const tag = part.trim();
        if (!tag) continue;
        if (next.includes(tag)) {
          shakeChip(tag);
          onReject?.(tag, 'duplicate');
        } else if (next.length >= max) {
          shakeField();
          onReject?.(tag, 'max');
        } else if (validate && !validate(tag, next)) {
          shakeField();
          onReject?.(tag, 'invalid');
        } else {
          chips.forget(tag);
          next.push(tag);
          changed = true;
        }
      }
      if (changed) setTags(next);
    };

    const removeTag = (tag: string) =>
      chips.remove(tag, () => setTags(latest.current.filter((t) => t !== tag)));

    const setRefs = (node: HTMLInputElement | null) => {
      inputRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    const last = tags[tags.length - 1];

    return (
      <div
        data-slot="tag-input"
        data-disabled={disabled ? '' : undefined}
        data-aui-shake={fieldShake}
        className={cn('aui-field aui-tags', className)}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) {
            e.preventDefault();
            inputRef.current?.focus();
          }
        }}
      >
        {tags.map((tag) => (
          <Chip
            key={tag}
            still={chips.isStill(tag)}
            leaving={chips.isLeaving(tag)}
            selected={armed && tag === last}
            shake={chipShake(tag)}
            removeLabel={removeLabel(tag)}
            onRemove={disabled ? undefined : () => removeTag(tag)}
          >
            {tag}
          </Chip>
        ))}
        <input
          ref={setRefs}
          type="text"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="enter"
          placeholder={placeholder}
          disabled={disabled}
          className="aui-field-input"
          {...props}
          {...field}
          value={text}
          onChange={(e) => {
            const v = e.target.value;
            // a comma typed through an IME arrives here rather than as a key press
            if (/[,，]/.test(v)) {
              const parts = v.split(/[,，]/);
              const rest = parts.pop() ?? '';
              add(parts.join(','));
              setText(rest);
            } else setText(v);
            setArmed(false);
          }}
          onKeyDown={(e) => {
            onKeyDown?.(e);
            if (e.defaultPrevented || e.nativeEvent.isComposing) return;
            if ((e.key === 'Enter' || e.key === ',' || e.key === '，') && text.trim()) {
              e.preventDefault();
              add(text);
              setText('');
            } else if (e.key === 'Backspace' && !text && last !== undefined) {
              e.preventDefault();
              if (armed) {
                setArmed(false);
                removeTag(last);
              } else setArmed(true);
            } else if (e.key !== 'Shift') {
              setArmed(false);
            }
          }}
          onPaste={(e) => {
            onPaste?.(e);
            const pasted = e.clipboardData.getData('text');
            if (!e.defaultPrevented && SPLIT.test(pasted)) {
              e.preventDefault();
              add(text + pasted);
              setText('');
            }
          }}
          onBlur={(e) => {
            onBlur?.(e);
            setArmed(false);
          }}
        />
      </div>
    );
  },
);
TagInput.displayName = 'TagInput';
