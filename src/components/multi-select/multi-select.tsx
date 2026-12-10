import * as PopoverPrimitive from '@radix-ui/react-popover';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { useControllableState } from '../../lib/use-controllable-state';
import { useFieldControlProps } from '../form-field/form-field-context';
import { ChevronDownIcon, SearchIcon } from '../icon/icon';
import { Chip, useChipExit } from '../listbox/chip';
import {
  HighlightText,
  ListEmpty,
  OptionBox,
  defaultListFilter,
  filterOptions,
  useSlidingHighlight,
  type ListFilter,
  type ListOption,
} from '../listbox/listbox';

export interface MultiSelectProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'defaultValue' | 'onChange'
> {
  options: readonly ListOption[];
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  placeholder?: React.ReactNode;
  /**
   * Chips shown before the rest fold into "+N". Defaults to 3, or to all of them with
   * `wrap`. Without `wrap` the field stays one line tall: chips shrink with an ellipsis
   * rather than wrap.
   */
  maxVisible?: number;
  /** Let chips wrap onto more lines (the field grows). */
  wrap?: boolean;
  /** Put a search box at the top of the list. */
  searchable?: boolean;
  /** Placeholder of the search box. Defaults to "Search". */
  searchPlaceholder?: string;
  filter?: ListFilter;
  /** Footer action labels. Default "Select all" and "Clear". */
  selectAllLabel?: React.ReactNode;
  clearLabel?: React.ReactNode;
  /** Set to false to hide the footer. */
  footer?: boolean;
  /** Shown when the search matches nothing. Defaults to "No results". */
  emptyText?: React.ReactNode;
  /** Accessible name of a chip's ×. Defaults to `Remove ${label}`. */
  removeLabel?: (label: string) => string;
  disabled?: boolean;
  /** Class for the floating list. */
  contentClassName?: string;
}

/**
 * Pick several options. Choices show as pale gold chips (text plus ×, no dot) and fold
 * into "+N" past `maxVisible`; the list has Select all / Clear in its footer and can be
 * searched. The field is an ARIA combobox over a multi-select listbox: arrows move,
 * Enter or Space toggles, Esc closes.
 */
export const MultiSelect = React.forwardRef<HTMLDivElement, MultiSelectProps>(
  (
    {
      options,
      value: valueProp,
      defaultValue,
      onValueChange,
      placeholder,
      maxVisible,
      wrap = false,
      searchable = false,
      searchPlaceholder = 'Search',
      filter = defaultListFilter,
      selectAllLabel = 'Select all',
      clearLabel = 'Clear',
      footer = true,
      emptyText = 'No results',
      removeLabel = (label) => `Remove ${label}`,
      disabled,
      className,
      contentClassName,
      onKeyDown,
      ...props
    },
    ref,
  ) => {
    const [value, setValue] = useControllableState({
      value: valueProp,
      defaultValue: defaultValue ?? [],
      onChange: onValueChange,
    });
    const latest = React.useRef(value);
    React.useLayoutEffect(() => {
      latest.current = value;
    });
    const [open, setOpen] = React.useState(false);
    const [query, setQuery] = React.useState('');
    const [activeValue, setActiveValue] = React.useState<string | null>(null);
    const fieldRef = React.useRef<HTMLDivElement | null>(null);
    const listRef = React.useRef<HTMLDivElement | null>(null);
    const scrollNext = React.useRef(false);
    const listId = React.useId();
    const field = useFieldControlProps(props);
    const chips = useChipExit(value);
    const { element: highlight, place } = useSlidingHighlight();

    const rows = React.useMemo(
      () => filterOptions(options, searchable ? query : '', filter),
      [options, searchable, query, filter],
    );
    const enabled = rows.filter((r) => !r.option.disabled);
    let activeIndex = rows.findIndex((r) => r.option.value === activeValue && !r.option.disabled);
    if (activeIndex < 0 && enabled[0]) activeIndex = rows.indexOf(enabled[0]);
    const active = rows[activeIndex];
    const optionId = (i: number) => `${listId}-o${i}`;

    React.useLayoutEffect(() => {
      if (!open) return;
      const row = listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
      place(row ?? null);
      if (row && scrollNext.current) row.scrollIntoView({ block: 'nearest' });
      scrollNext.current = false;
    }, [open, activeIndex, rows, place]);

    const toggle = (option: ListOption) => {
      if (option.disabled) return;
      const has = value.includes(option.value);
      if (!has) chips.forget(option.value);
      setValue(has ? value.filter((v) => v !== option.value) : [...value, option.value]);
      setActiveValue(option.value);
    };
    const move = (d: 1 | -1) => {
      if (!enabled.length) return;
      const at = active ? enabled.indexOf(active) : -1;
      scrollNext.current = true;
      setActiveValue(enabled[(at + d + enabled.length) % enabled.length]!.option.value);
    };
    const openList = () => {
      if (disabled) return;
      setActiveValue(value[0] ?? null);
      setQuery('');
      setOpen(true);
    };

    // keys shared by the field (no search) and the search box
    const listKeys = (e: React.KeyboardEvent) => {
      if (e.nativeEvent.isComposing) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!open) openList();
        else move(e.key === 'ArrowDown' ? 1 : -1);
      } else if (e.key === 'Enter' || (e.key === ' ' && !searchable)) {
        e.preventDefault();
        if (!open) openList();
        else if (active) toggle(active.option);
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        setOpen(false);
        fieldRef.current?.focus();
      }
    };

    const byValue = new Map(options.map((o) => [o.value, o]));
    const chosen = value.map((v) => byValue.get(v) ?? { value: v, label: v });
    const limit = maxVisible ?? (wrap ? Infinity : 3);
    const shown = chosen.slice(0, limit);
    const hidden = chosen.slice(limit);

    const setRefs = (node: HTMLDivElement | null) => {
      fieldRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    return (
      <PopoverPrimitive.Root open={open} onOpenChange={(o) => (o ? openList() : setOpen(false))}>
        <PopoverPrimitive.Anchor asChild>
          <div
            ref={setRefs}
            role="combobox"
            tabIndex={disabled ? -1 : 0}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={listId}
            aria-activedescendant={
              open && !searchable && active ? optionId(activeIndex) : undefined
            }
            aria-disabled={disabled || undefined}
            data-slot="multi-select"
            data-state={open ? 'open' : 'closed'}
            data-wrap={wrap ? '' : undefined}
            data-disabled={disabled ? '' : undefined}
            className={cn('aui-field aui-multi', className)}
            {...props}
            {...field}
            onClick={() => (open ? setOpen(false) : openList())}
            onKeyDown={(e) => {
              onKeyDown?.(e);
              if (!e.defaultPrevented) listKeys(e);
            }}
          >
            {shown.map((o) => (
              <Chip
                key={o.value}
                title={o.label}
                still={chips.isStill(o.value)}
                leaving={chips.isLeaving(o.value)}
                removeLabel={removeLabel(o.label)}
                onRemove={
                  disabled
                    ? undefined
                    : () =>
                        chips.remove(o.value, () =>
                          setValue(latest.current.filter((v) => v !== o.value)),
                        )
                }
              >
                {o.label}
              </Chip>
            ))}
            {hidden.length ? (
              <span
                className="aui-chip"
                data-more=""
                data-static=""
                title={hidden.map((o) => o.label).join(', ')}
              >
                +{hidden.length}
              </span>
            ) : null}
            {chosen.length === 0 ? (
              <span className="aui-multi-placeholder">{placeholder}</span>
            ) : null}
            <ChevronDownIcon className="aui-chev" aria-hidden="true" />
          </div>
        </PopoverPrimitive.Anchor>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            align="start"
            sideOffset={6}
            className={cn('aui-pop aui-multi-content', contentClassName)}
            style={
              {
                width: 'var(--radix-popover-trigger-width)',
                '--aui-pop-available': 'var(--radix-popover-content-available-height)',
                '--aui-pop-origin': 'var(--radix-popover-content-transform-origin)',
              } as React.CSSProperties
            }
            onOpenAutoFocus={(e) => {
              if (!searchable) e.preventDefault();
            }}
            onCloseAutoFocus={(e) => e.preventDefault()}
            onInteractOutside={(e) => {
              if (fieldRef.current?.contains(e.target as Node)) e.preventDefault();
            }}
          >
            {searchable ? (
              <div className="aui-pop-search">
                <SearchIcon aria-hidden="true" />
                <input
                  type="text"
                  role="combobox"
                  aria-expanded={open}
                  aria-controls={listId}
                  aria-autocomplete="list"
                  aria-activedescendant={active ? optionId(activeIndex) : undefined}
                  aria-label={typeof searchPlaceholder === 'string' ? searchPlaceholder : 'Search'}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={searchPlaceholder}
                  className="aui-field-input"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveValue(null);
                  }}
                  onKeyDown={listKeys}
                />
              </div>
            ) : null}
            <div
              ref={listRef}
              id={listId}
              role="listbox"
              aria-multiselectable="true"
              aria-labelledby={field['aria-labelledby']}
              aria-label={field['aria-label']}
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
                        aria-selected={value.includes(r.option.value)}
                        aria-disabled={r.option.disabled || undefined}
                        data-active={i === activeIndex ? '' : undefined}
                        className="aui-option"
                        onPointerDown={(e) => e.preventDefault()}
                        onPointerMove={() => {
                          if (!r.option.disabled && i !== activeIndex)
                            setActiveValue(r.option.value);
                        }}
                        onClick={() => toggle(r.option)}
                      >
                        <OptionBox />
                        <span className="aui-option-label">
                          <HighlightText text={r.option.label} ranges={r.ranges} />
                        </span>
                        {r.option.description != null ? (
                          <span className="aui-option-desc">{r.option.description}</span>
                        ) : null}
                      </div>
                    </React.Fragment>
                  );
                })
              ) : (
                <ListEmpty>{emptyText}</ListEmpty>
              )}
            </div>
            {footer ? (
              <div className="aui-pop-foot">
                <button
                  type="button"
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => {
                    const all = options.filter((o) => !o.disabled).map((o) => o.value);
                    all.forEach((v) => chips.forget(v));
                    setValue([...value, ...all.filter((v) => !value.includes(v))]);
                  }}
                >
                  {selectAllLabel}
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => setValue([])}
                >
                  {clearLabel}
                </button>
              </div>
            ) : null}
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    );
  },
);
MultiSelect.displayName = 'MultiSelect';
