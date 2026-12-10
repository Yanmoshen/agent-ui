import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { useReturnFocus } from '../../lib/use-return-focus';
import { useControllableState } from '../../lib/use-controllable-state';
import { useReplay } from '../../lib/use-replay';
import { useScrollGutter } from '../../lib/use-scroll-gutter';
import { Kbd } from '../kbd/kbd';
import { HighlightText, ListEmpty, useSlidingHighlight } from '../listbox/listbox';
import { indicesToRanges, matchCommand, type CommandMatch } from './fuzzy';

export interface CommandItem {
  /** Unique within its page. */
  id: string;
  label: string;
  /** Secondary text after the label (e.g. the English name). Also searched. */
  description?: string;
  /**
   * Extra search terms. For pinyin, pass the initials ("jdt" for 进度条): a keyword with one
   * letter per character of the label marks the matched characters.
   */
  keywords?: readonly string[];
  icon?: React.ReactNode;
  /** Keyboard hint, e.g. `['Ctrl', 'N']`. */
  shortcut?: readonly string[];
  /** Open this nested page (a key of `pages`) instead of running. */
  page?: string;
  onSelect?: () => void;
}

export interface CommandGroup {
  heading: string;
  items: readonly CommandItem[];
}

export interface CommandPage {
  /** Shown as the crumb in the search row. */
  title: string;
  placeholder?: string;
  groups: readonly CommandGroup[];
}

export interface CommandPaletteLabels {
  /** Dialog name for screen readers. */
  title: string;
  /** Accessible name of the result list. */
  results: string;
  placeholder: string;
  empty: (query: string) => React.ReactNode;
  emptyHint: React.ReactNode;
  /** Running an item (footer hint; the active row shows it with ↵). */
  open: string;
  /** Opening a nested page (the active row shows it with →). */
  enter: string;
  select: string;
  back: string;
  close: string;
}

const defaultLabels: CommandPaletteLabels = {
  title: 'Command palette',
  results: 'Results',
  placeholder: 'Search…',
  empty: (q) => <>No results for “{q}”</>,
  emptyHint: 'Try fewer letters or initials',
  open: 'Open',
  enter: 'Enter',
  select: 'Select',
  back: 'Back',
  close: 'Close',
};

export interface CommandPaletteProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The top-level results. */
  groups: readonly CommandGroup[];
  /** Nested pages, opened by an item's `page`. */
  pages?: Readonly<Record<string, CommandPage>>;
  /**
   * Toggle with Ctrl+K / ⌘K. Off by default; pass `true` (K) or another letter. Or call
   * `useCommandPaletteHotkey` yourself.
   */
  hotkey?: boolean | string;
  /** Called for every item that runs (after its own `onSelect`). */
  onSelect?: (item: CommandItem) => void;
  /** Close after an item runs. Defaults to true. */
  closeOnSelect?: boolean;
  labels?: Partial<CommandPaletteLabels>;
  className?: string;
}

/**
 * Calls `onTrigger` on Ctrl + key / ⌘ + key (K by default). Use it to open a CommandPalette
 * from anywhere in your app.
 */
export function useCommandPaletteHotkey(
  onTrigger: () => void,
  { key = 'k', enabled = true }: { key?: string; enabled?: boolean } = {},
) {
  const handler = React.useRef(onTrigger);
  React.useLayoutEffect(() => {
    handler.current = onTrigger;
  });
  React.useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === key.toLowerCase()) {
        e.preventDefault();
        handler.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [key, enabled]);
}

const SearchIcon = () => (
  <svg className="aui-cmd-glass" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-4-4" />
  </svg>
);

const Gutter = () => {
  useScrollGutter(true);
  return null;
};

interface Row {
  item: CommandItem;
  match: CommandMatch;
}

/**
 * A command palette on a blurred scrim (Radix Dialog: focus is trapped and restored).
 * Fuzzy search over labels, descriptions and keywords marks the matched characters in gold.
 * The list keeps a fixed height; a highlight slides between rows. Items can open nested
 * pages (a crumb shows where you are); Backspace on an empty search goes back.
 */
export function CommandPalette({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  groups,
  pages,
  hotkey = false,
  onSelect,
  closeOnSelect = true,
  labels: labelsProp,
  className,
}: CommandPaletteProps) {
  const labels = { ...defaultLabels, ...labelsProp };
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  useCommandPaletteHotkey(() => setOpen(!open), {
    key: typeof hotkey === 'string' ? hotkey : 'k',
    enabled: hotkey !== false,
  });
  // a fresh search (and top page) every time it opens; the panel stays mounted while it
  // animates out
  const [session, setSession] = React.useState(0);
  const [wasOpen, setWasOpen] = React.useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setSession((n) => n + 1);
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="aui-scrim aui-cmd-scrim" />
        <Palette
          key={session}
          groups={groups}
          pages={pages}
          labels={labels}
          onSelect={onSelect}
          close={() => setOpen(false)}
          closeOnSelect={closeOnSelect}
          className={className}
        />
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function Palette({
  groups,
  pages,
  labels,
  onSelect,
  close,
  closeOnSelect,
  className,
}: {
  groups: readonly CommandGroup[];
  pages: Readonly<Record<string, CommandPage>> | undefined;
  labels: CommandPaletteLabels;
  onSelect: ((item: CommandItem) => void) | undefined;
  close: () => void;
  closeOnSelect: boolean;
  className: string | undefined;
}) {
  const [query, setQuery] = React.useState('');
  const [stack, setStack] = React.useState<string[]>([]);
  const [active, setActive] = React.useState(0);
  const [bump, replayBump] = useReplay();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const jump = React.useRef(true);
  const scrollOnMove = React.useRef(false);
  const { element: highlight, place } = useSlidingHighlight();
  const id = React.useId();
  const returnFocus = useReturnFocus();

  const pageKey = stack[stack.length - 1];
  const page = pageKey ? pages?.[pageKey] : undefined;
  const shown = page ? page.groups : groups;

  const results = React.useMemo(() => {
    const out: Array<{ heading: string; rows: Row[] }> = [];
    for (const g of shown) {
      const rows: Row[] = [];
      for (const item of g.items) {
        const match = matchCommand(item, query);
        if (match) rows.push({ item, match });
      }
      if (query.trim()) rows.sort((a, b) => b.match.score - a.match.score);
      if (rows.length) out.push({ heading: g.heading, rows });
    }
    return out;
  }, [shown, query]);
  const flat = React.useMemo(() => results.flatMap((g) => g.rows), [results]);
  const current = Math.min(active, Math.max(0, flat.length - 1));

  // Place the highlight on the active row: it jumps after a new search, slides otherwise.
  React.useLayoutEffect(() => {
    const row = listRef.current?.querySelector<HTMLElement>(`[data-index="${current}"]`) ?? null;
    place(row, jump.current);
    jump.current = false;
    if (row && scrollOnMove.current) row.scrollIntoView({ block: 'nearest' });
    scrollOnMove.current = false;
  }, [current, results, place]);

  const reset = () => {
    jump.current = true;
    setActive(0);
    if (listRef.current) listRef.current.scrollTop = 0;
  };
  const goTo = (next: string[]) => {
    setStack(next);
    setQuery('');
    reset();
    replayBump();
  };
  const run = (row: Row | undefined) => {
    if (!row) return;
    const { item } = row;
    if (item.page && pages?.[item.page]) {
      goTo([...stack, item.page]);
      return;
    }
    if (closeOnSelect) close();
    item.onSelect?.();
    onSelect?.(item);
  };
  const move = (delta: number) => {
    if (!flat.length) return;
    scrollOnMove.current = true;
    setActive((current + delta + flat.length) % flat.length);
  };

  const listId = `${id}-list`;
  const optionId = (i: number) => `${id}-opt-${i}`;
  let index = -1;

  return (
    <DialogPrimitive.Content
      className={cn('aui-cmd', className)}
      data-aui-bump={bump}
      aria-describedby={undefined}
      onOpenAutoFocus={(e) => {
        returnFocus.capture();
        e.preventDefault();
        inputRef.current?.focus();
      }}
      onCloseAutoFocus={returnFocus.restore}
      onEscapeKeyDown={(e) => {
        if (stack.length) {
          e.preventDefault();
          goTo(stack.slice(0, -1));
        }
      }}
    >
      <Gutter />
      <DialogPrimitive.Title className="sr-only">{labels.title}</DialogPrimitive.Title>
      <div className="aui-cmd-top">
        <SearchIcon />
        {page ? (
          <span key={pageKey} className="aui-cmd-crumb">
            {page.title}
          </span>
        ) : null}
        <input
          ref={inputRef}
          className="aui-cmd-input"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={flat.length ? optionId(current) : undefined}
          aria-label={labels.title}
          autoComplete="off"
          spellCheck={false}
          placeholder={page?.placeholder ?? labels.placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            reset();
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              move(1);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              move(-1);
            } else if (e.key === 'Enter') {
              e.preventDefault();
              run(flat[current]);
            } else if (e.key === 'Backspace' && !query && stack.length) {
              e.preventDefault();
              goTo(stack.slice(0, -1));
            } else if (e.key === 'Tab') {
              e.preventDefault();
            }
          }}
        />
        <Kbd variant="subtle" className="aui-cmd-esc">
          Esc
        </Kbd>
      </div>
      <div
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={labels.results}
        className="aui-cmd-list"
        onPointerDown={(e) => e.preventDefault()}
        onClick={(e) => {
          const el = (e.target as HTMLElement).closest<HTMLElement>('[data-index]');
          if (el) run(flat[Number(el.dataset.index)]);
        }}
      >
        {highlight}
        {flat.length === 0 ? (
          <div className="aui-cmd-empty">
            <ListEmpty>
              <span className="aui-cmd-empty-title">{labels.empty(query.trim())}</span>
              <small>{labels.emptyHint}</small>
            </ListEmpty>
          </div>
        ) : (
          results.map((g) => (
            <div key={g.heading} role="group" aria-labelledby={`${id}-${g.heading}`}>
              <div id={`${id}-${g.heading}`} className="aui-cmd-heading" role="presentation">
                {g.heading}
              </div>
              {g.rows.map((row) => {
                index += 1;
                const i = index;
                const selected = i === current;
                const { item, match } = row;
                return (
                  <div
                    key={item.id}
                    id={optionId(i)}
                    data-index={i}
                    role="option"
                    aria-selected={selected}
                    className="aui-cmd-item"
                    onPointerMove={() => {
                      if (i !== current) setActive(i);
                    }}
                  >
                    <span className="aui-cmd-icon" aria-hidden="true">
                      {item.icon}
                    </span>
                    <span className="aui-cmd-label">
                      <HighlightText
                        text={item.label}
                        ranges={indicesToRanges(item.label, match.label)}
                      />
                      {item.description ? (
                        <span className="aui-cmd-desc">
                          <HighlightText
                            text={item.description}
                            ranges={indicesToRanges(item.description, match.description)}
                          />
                        </span>
                      ) : null}
                    </span>
                    {item.shortcut ? (
                      <span className="aui-cmd-keys" aria-hidden="true">
                        {item.shortcut.map((k) => (
                          <Kbd key={k} variant="subtle">
                            {k}
                          </Kbd>
                        ))}
                      </span>
                    ) : null}
                    <span className="aui-cmd-go" aria-hidden="true">
                      {item.page ? `${labels.enter} →` : `${labels.open} ↵`}
                    </span>
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>
      <div className="aui-cmd-foot" aria-hidden="true">
        <span>
          <Kbd variant="subtle">↑</Kbd>
          <Kbd variant="subtle">↓</Kbd>
          {labels.select}
        </span>
        <span>
          <Kbd variant="subtle">↵</Kbd>
          {labels.open}
        </span>
        <span>
          <Kbd variant="subtle">⌫</Kbd>
          {labels.back}
        </span>
        <span>
          <Kbd variant="subtle">Esc</Kbd>
          {labels.close}
        </span>
      </div>
    </DialogPrimitive.Content>
  );
}
