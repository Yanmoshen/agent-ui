import * as PopoverPrimitive from '@radix-ui/react-popover';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { useControllableState } from '../../lib/use-controllable-state';
import { FieldCheck, useFieldControlProps } from '../form-field/form-field-context';
import { ChevronDownIcon } from '../icon/icon';
import {
  HighlightText,
  ListEmpty,
  OptionCheck,
  defaultListFilter,
  filterOptions,
  useSlidingHighlight,
  type ListFilter,
  type ListMatch,
  type ListOption,
} from '../listbox/listbox';

export interface ComboboxProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'value' | 'defaultValue' | 'onChange' | 'size'
> {
  options: readonly ListOption[];
  /** The chosen option's value; '' when none. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, option: ListOption | undefined) => void;
  /** Called with the typed text, e.g. to load options from a server. */
  onInputValueChange?: (text: string) => void;
  /**
   * Which options match the typed text, and which characters to mark. Defaults to a
   * case-insensitive "includes" on the label. Pass your own for pinyin, fuzzy search…
   */
  filter?: ListFilter;
  /** Shown when nothing matches. Defaults to "No results". */
  emptyText?: React.ReactNode;
  /** Icon at the start of the field. */
  icon?: React.ReactNode;
  /** Class for the field box (`className` goes there too); this one is for the list. */
  contentClassName?: string;
}

type Row = { option: ListOption; ranges: ListMatch['ranges'] };

/**
 * A searchable select: type to filter, the matching characters turn bold gold, arrows
 * move, Enter picks, Esc closes. The input is a real ARIA combobox (aria-expanded,
 * aria-controls, aria-activedescendant) over a listbox; focus never leaves the input.
 * Built from Radix Popover (positioning, outside click) and a small listbox of our own.
 */
export const Combobox = React.forwardRef<HTMLInputElement, ComboboxProps>(
  (
    {
      options,
      value: valueProp,
      defaultValue,
      onValueChange,
      onInputValueChange,
      filter = defaultListFilter,
      emptyText = 'No results',
      icon,
      placeholder,
      disabled,
      className,
      contentClassName,
      onFocus,
      onBlur,
      onKeyDown,
      ...props
    },
    ref,
  ) => {
    const [value, setValue] = useControllableState({
      value: valueProp,
      defaultValue: defaultValue ?? '',
    });
    const selected = options.find((o) => o.value === value);
    const [open, setOpen] = React.useState(false);
    const [text, setText] = React.useState('');
    const [editing, setEditing] = React.useState(false);
    const [activeValue, setActiveValue] = React.useState<string | null>(null);
    const fieldRef = React.useRef<HTMLDivElement | null>(null);
    const listRef = React.useRef<HTMLDivElement | null>(null);
    const scrollNext = React.useRef(false);
    const listId = React.useId();
    const field = useFieldControlProps(props);
    const { element: highlight, place } = useSlidingHighlight();

    const rows: Row[] = React.useMemo(
      () => filterOptions(options, editing ? text : '', filter),
      [options, editing, text, filter],
    );
    const enabled = rows.filter((r) => !r.option.disabled);
    let activeIndex = rows.findIndex((r) => r.option.value === activeValue && !r.option.disabled);
    if (activeIndex < 0 && enabled[0]) activeIndex = rows.indexOf(enabled[0]);
    const active = rows[activeIndex];
    const optionId = (i: number) => `${listId}-o${i}`;

    // Move the gold block once per active-row change (one measurement, then a transition).
    React.useLayoutEffect(() => {
      if (!open) return;
      const row = listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
      place(row ?? null);
      if (row && scrollNext.current) row.scrollIntoView({ block: 'nearest' });
      scrollNext.current = false;
    }, [open, activeIndex, rows, place]);

    const openList = () => {
      if (disabled || open) return;
      setActiveValue(value || null);
      setOpen(true);
    };
    const pick = (option: ListOption) => {
      if (option.disabled) return;
      setValue(option.value);
      onValueChange?.(option.value, option);
      setEditing(false);
      setOpen(false);
    };
    const move = (d: 1 | -1) => {
      if (!enabled.length) return;
      const at = active ? enabled.indexOf(active) : -1;
      const next = enabled[(at + d + enabled.length) % enabled.length]!;
      scrollNext.current = true;
      setActiveValue(next.option.value);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      onKeyDown?.(e);
      if (e.defaultPrevented || e.nativeEvent.isComposing) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!open) openList();
        else move(e.key === 'ArrowDown' ? 1 : -1);
      } else if (e.key === 'Enter') {
        if (open && active) {
          e.preventDefault();
          pick(active.option);
        }
      } else if (e.key === 'Escape') {
        if (open) {
          e.preventDefault();
          setOpen(false);
        } else if (editing) {
          setEditing(false);
        }
      } else if (e.key === 'Tab') {
        setOpen(false);
      }
    };

    const inputText = editing ? text : (selected?.label ?? '');

    return (
      <PopoverPrimitive.Root open={open} onOpenChange={(o) => (o ? openList() : setOpen(false))}>
        <PopoverPrimitive.Anchor asChild>
          <div
            ref={fieldRef}
            data-slot="combobox"
            data-state={open ? 'open' : 'closed'}
            data-disabled={disabled ? '' : undefined}
            className={cn('aui-field aui-combobox', className)}
            onPointerDown={(e) => {
              // a click anywhere on the box (icon, chevron) focuses the input and opens
              const input = fieldRef.current?.querySelector('input');
              if (input && e.target !== input) {
                e.preventDefault();
                input.focus();
              }
              if (!disabled) {
                if (open && e.target !== input) setOpen(false);
                else openList();
              }
            }}
          >
            {icon != null ? (
              <span className="aui-field-icon" aria-hidden="true">
                {icon}
              </span>
            ) : null}
            <input
              ref={ref}
              type="text"
              role="combobox"
              aria-expanded={open}
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={open && active ? optionId(activeIndex) : undefined}
              autoComplete="off"
              spellCheck={false}
              placeholder={placeholder}
              disabled={disabled}
              className="aui-field-input"
              {...props}
              {...field}
              value={inputText}
              onChange={(e) => {
                setText(e.target.value);
                setEditing(true);
                setActiveValue(null);
                setOpen(true);
                onInputValueChange?.(e.target.value);
              }}
              onFocus={(e) => {
                onFocus?.(e);
                openList();
              }}
              onBlur={(e) => {
                onBlur?.(e);
                setEditing(false);
                setOpen(false);
              }}
              onKeyDown={handleKeyDown}
            />
            <FieldCheck />
            <ChevronDownIcon className="aui-chev" aria-hidden="true" />
          </div>
        </PopoverPrimitive.Anchor>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            align="start"
            sideOffset={6}
            className={cn('aui-pop aui-combobox-content', contentClassName)}
            style={
              {
                width: 'var(--radix-popover-trigger-width)',
                '--aui-pop-available': 'var(--radix-popover-content-available-height)',
                '--aui-pop-origin': 'var(--radix-popover-content-transform-origin)',
              } as React.CSSProperties
            }
            onOpenAutoFocus={(e) => e.preventDefault()}
            onCloseAutoFocus={(e) => e.preventDefault()}
            onInteractOutside={(e) => {
              if (fieldRef.current?.contains(e.target as Node)) e.preventDefault();
            }}
          >
            <div
              ref={listRef}
              id={listId}
              role="listbox"
              aria-label={props['aria-label'] ?? undefined}
              aria-labelledby={field['aria-labelledby']}
              className="aui-pop-scroll"
              onPointerLeave={() => place(null)}
            >
              {highlight}
              {rows.length ? (
                rows.map((r, i) => {
                  const heading =
                    r.option.group && r.option.group !== rows[i - 1]?.option.group
                      ? r.option.group
                      : null;
                  return (
                    <React.Fragment key={r.option.value}>
                      {heading ? (
                        <div className="aui-list-group" role="presentation">
                          {heading}
                        </div>
                      ) : null}
                      <div
                        id={optionId(i)}
                        role="option"
                        data-index={i}
                        aria-selected={r.option.value === value}
                        aria-disabled={r.option.disabled || undefined}
                        data-active={i === activeIndex ? '' : undefined}
                        className="aui-option"
                        onPointerDown={(e) => e.preventDefault()}
                        onPointerMove={() => {
                          if (!r.option.disabled && i !== activeIndex)
                            setActiveValue(r.option.value);
                        }}
                        onClick={() => pick(r.option)}
                      >
                        <span className="aui-option-label">
                          <HighlightText text={r.option.label} ranges={r.ranges} />
                        </span>
                        {r.option.description != null ? (
                          <span className="aui-option-desc">{r.option.description}</span>
                        ) : null}
                        <OptionCheck />
                      </div>
                    </React.Fragment>
                  );
                })
              ) : (
                <ListEmpty>{emptyText}</ListEmpty>
              )}
            </div>
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    );
  },
);
Combobox.displayName = 'Combobox';
