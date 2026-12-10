import * as React from 'react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from '../../lib/compose-refs';
import { useControllableState } from '../../lib/use-controllable-state';
import { useFieldControlProps } from '../form-field/form-field-context';
import { CloseIcon, SearchIcon } from '../icon/icon';
import { Kbd } from '../kbd/kbd';
import { Spinner } from '../spinner/spinner';

export interface SearchInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'value' | 'defaultValue' | 'onChange' | 'size' | 'type'
> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Swap the magnifier for a spinner while results load. */
  loading?: boolean;
  /**
   * Focus this field with Ctrl+K / ⌘K from anywhere on the page, and show the hint.
   * Defaults to true; turn it off when a page has more than one search field.
   */
  shortcut?: boolean;
  /** Start as a 34px round button that grows into a field on click or focus. */
  collapsible?: boolean;
  /** Accessible name of the clear button. Default "Clear search". */
  clearLabel?: string;
  /** Class for the field box. */
  className?: string;
}

const isMac = () =>
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform);

/**
 * A search field: Ctrl+K / ⌘K focuses it (shown with Kbd), a spinner replaces the
 * magnifier while `loading`, and a clear button pops in once there is text. Esc clears;
 * a second Esc collapses the `collapsible` variant, which is a round 34px button with the
 * magnifier exactly centred until it is opened.
 */
export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  (
    {
      value: valueProp,
      defaultValue,
      onValueChange,
      loading = false,
      shortcut = true,
      collapsible = false,
      clearLabel = 'Clear search',
      placeholder,
      disabled,
      className,
      onKeyDown,
      onFocus,
      onBlur,
      ...props
    },
    ref,
  ) => {
    const [value, setValue] = useControllableState({
      value: valueProp,
      defaultValue: defaultValue ?? '',
      onChange: onValueChange,
    });
    const [focused, setFocused] = React.useState(false);
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    const refs = useComposedRefs(ref, inputRef);
    const field = useFieldControlProps(props);
    const [mac] = React.useState(isMac);

    React.useEffect(() => {
      if (!shortcut || disabled) return;
      const onKey = (e: KeyboardEvent) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
          e.preventDefault();
          inputRef.current?.focus();
          inputRef.current?.select();
        }
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }, [shortcut, disabled]);

    const hasValue = value.length > 0;
    const open = !collapsible || focused || hasValue;

    return (
      <div
        data-slot="search-input"
        data-has-value={hasValue ? '' : undefined}
        data-collapsible={collapsible ? '' : undefined}
        data-state={collapsible ? (open ? 'open' : 'closed') : undefined}
        data-disabled={disabled ? '' : undefined}
        className={cn('aui-field aui-search', className)}
        onPointerDown={(e) => {
          if (e.target !== inputRef.current && !disabled) {
            e.preventDefault();
            inputRef.current?.focus();
          }
        }}
      >
        <span className="aui-search-icon" data-loading={loading ? '' : undefined}>
          <SearchIcon className="aui-search-glass" aria-hidden="true" />
          {loading ? <Spinner className="aui-search-spin" /> : null}
        </span>
        <input
          ref={refs}
          type="search"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          aria-keyshortcuts={shortcut ? 'Control+K Meta+K' : undefined}
          aria-busy={loading || undefined}
          placeholder={placeholder}
          disabled={disabled}
          className="aui-field-input"
          {...props}
          {...field}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          onKeyDown={(e) => {
            onKeyDown?.(e);
            if (e.defaultPrevented || e.key !== 'Escape') return;
            if (hasValue) {
              e.preventDefault();
              e.stopPropagation();
              setValue('');
            } else if (collapsible) {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
        />
        {shortcut ? (
          <span className="aui-search-kbd" aria-hidden="true">
            <Kbd variant="subtle">{mac ? '⌘' : 'Ctrl'}</Kbd>
            <Kbd variant="subtle">K</Kbd>
          </span>
        ) : null}
        <button
          type="button"
          tabIndex={hasValue ? 0 : -1}
          aria-label={clearLabel}
          aria-hidden={!hasValue || undefined}
          disabled={disabled}
          className="aui-field-btn aui-search-clear"
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => {
            setValue('');
            inputRef.current?.focus();
          }}
        >
          <CloseIcon aria-hidden="true" />
        </button>
      </div>
    );
  },
);
SearchInput.displayName = 'SearchInput';
