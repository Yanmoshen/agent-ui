import * as React from 'react';
import { cn } from '../../lib/cn';

export type Theme = 'light' | 'dark';

export interface ThemeToggleProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'onChange'
> {
  /** `switch`: a sky track where the sun sets into a moon and stars come out. `icon`: a square button. */
  variant?: 'switch' | 'icon';
  /** Controlled theme. Leave unset to follow and change the document instead. */
  theme?: Theme;
  /** Called with the new theme on every toggle. */
  onThemeChange?: (theme: Theme) => void;
  /**
   * Uncontrolled only: how the theme is stored on <html>. `data-theme` (default) sets
   * data-theme="light|dark"; `class` toggles the `dark` class.
   */
  attribute?: 'data-theme' | 'class';
  /** Accessible name. Defaults to "Dark theme" (the toggle is on when dark). */
  label?: string;
}

/** Reads the theme set on <html>: data-theme wins, then the `dark` / `light` class. */
export function readDocumentTheme(doc: Document | undefined = globalThis.document): Theme {
  const root = doc?.documentElement;
  if (!root) return 'light';
  const attr = root.getAttribute('data-theme');
  if (attr === 'dark' || attr === 'light') return attr;
  return root.classList.contains('dark') && !root.classList.contains('light') ? 'dark' : 'light';
}

function subscribeDocumentTheme(onChange: () => void) {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return () => {};
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class', 'data-theme'],
  });
  return () => mo.disconnect();
}

/** Applies a theme to <html>. */
export function applyDocumentTheme(
  theme: Theme,
  attribute: 'data-theme' | 'class' = 'data-theme',
  doc: Document = document,
) {
  const root = doc.documentElement;
  if (attribute === 'class') {
    root.classList.toggle('dark', theme === 'dark');
    root.classList.remove('light');
    if (root.getAttribute('data-theme')) root.removeAttribute('data-theme');
  } else {
    root.setAttribute('data-theme', theme);
  }
}

/**
 * Switches light and dark. Uncontrolled it reads and writes the theme on <html> (and stays
 * in sync when something else changes it); pass `theme` + `onThemeChange` to drive any
 * other theme state.
 */
export const ThemeToggle = React.forwardRef<HTMLButtonElement, ThemeToggleProps>(
  (
    {
      variant = 'switch',
      theme: themeProp,
      onThemeChange,
      attribute = 'data-theme',
      label = 'Dark theme',
      className,
      onClick,
      ...props
    },
    ref,
  ) => {
    const docTheme = React.useSyncExternalStore(
      subscribeDocumentTheme,
      () => readDocumentTheme(),
      () => 'light' as Theme,
    );
    const theme = themeProp ?? docTheme;
    const dark = theme === 'dark';

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      onClick?.(e);
      if (e.defaultPrevented) return;
      const next: Theme = dark ? 'light' : 'dark';
      if (themeProp === undefined)
        applyDocumentTheme(next, attribute, e.currentTarget.ownerDocument);
      onThemeChange?.(next);
    };

    if (variant === 'icon') {
      return (
        <button
          ref={ref}
          type="button"
          aria-label={label}
          aria-pressed={dark}
          data-state={theme}
          className={cn('aui-tti focus-ring', className)}
          onClick={handleClick}
          {...props}
        >
          <svg
            className="aui-tti-sun"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
          <svg
            className="aui-tti-moon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
          </svg>
        </button>
      );
    }

    return (
      <button
        ref={ref}
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={dark}
        data-state={theme}
        className={cn('aui-tt focus-ring', className)}
        onClick={handleClick}
        {...props}
      >
        <span aria-hidden="true">
          <i className="aui-tt-star" />
          <i className="aui-tt-star" />
          <i className="aui-tt-star" />
        </span>
        <span className="aui-tt-knob" aria-hidden="true">
          <span className="aui-tt-sun" />
          <span className="aui-tt-moon" />
        </span>
      </button>
    );
  },
);
ThemeToggle.displayName = 'ThemeToggle';
