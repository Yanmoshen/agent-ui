import * as React from 'react';
import { cn } from '../../lib/cn';
import { SparkBurst } from '../../lib/spark-burst';
import { Button, type ButtonProps } from '../button/button';

export interface CopyButtonProps extends Omit<ButtonProps, 'value' | 'onCopy' | 'asChild'> {
  /** Text to copy, or a function that returns it at click time. */
  value: string | (() => string);
  /** Called after a successful copy. */
  onCopy?: (value: string) => void;
  /** Called when neither the Clipboard API nor the fallback could copy. */
  onCopyError?: (error: unknown) => void;
  /** How long the copied state stays, in ms. Defaults to 1600. */
  timeout?: number;
  /** Label before copying. Defaults to "Copy". Also the name in icon-only mode. */
  label?: string;
  /** Label after copying. Defaults to "Copied". */
  copiedLabel?: string;
  /** Show only the icon (the label becomes the accessible name). */
  iconOnly?: boolean;
}

/** execCommand fallback for insecure contexts and browsers without navigator.clipboard. */
function legacyCopy(text: string, doc: Document): boolean {
  const ta = doc.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none;';
  doc.body.appendChild(ta);
  ta.select();
  let ok: boolean;
  try {
    ok = typeof doc.execCommand === 'function' && doc.execCommand('copy');
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}

export async function copyText(text: string, doc: Document = document): Promise<void> {
  const clip = doc.defaultView?.navigator?.clipboard;
  if (clip?.writeText) {
    try {
      await clip.writeText(text);
      return;
    } catch {
      // permission denied or insecure context: fall through to the legacy path
    }
  }
  if (!legacyCopy(text, doc)) throw new Error('Clipboard is not available');
}

/**
 * Copies `value`. On success the copy icon morphs into a drawn check, the label swaps to
 * the copied text with a small gold spark, and everything resets after `timeout`.
 * Without a Clipboard API it falls back to `execCommand('copy')`; if that fails too it
 * stays in its normal state and calls `onCopyError` instead of throwing.
 */
export const CopyButton = React.forwardRef<HTMLButtonElement, CopyButtonProps>(
  (
    {
      value,
      onCopy,
      onCopyError,
      timeout = 1600,
      label = 'Copy',
      copiedLabel = 'Copied',
      iconOnly = false,
      variant = 'ghost',
      size = 'sm',
      className,
      onClick,
      ...props
    },
    ref,
  ) => {
    const [copied, setCopied] = React.useState(false);
    const [burst, setBurst] = React.useState(0);
    const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
    const alive = React.useRef(true);
    React.useEffect(() => {
      alive.current = true;
      return () => {
        alive.current = false;
        clearTimeout(timer.current);
      };
    }, []);

    const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
      onClick?.(e);
      if (e.defaultPrevented) return;
      const text = typeof value === 'function' ? value() : value;
      const doc = e.currentTarget.ownerDocument;
      try {
        await copyText(text, doc);
      } catch (err) {
        onCopyError?.(err);
        return;
      }
      if (!alive.current) return;
      setCopied(true);
      setBurst((n) => n + 1);
      onCopy?.(text);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), timeout);
    };

    const name = copied ? copiedLabel : label;
    return (
      <>
        <Button
          ref={ref}
          variant={variant}
          size={size}
          iconOnly={iconOnly}
          aria-label={iconOnly ? name : undefined}
          data-copied={copied ? '' : undefined}
          className={cn('overflow-visible', className)}
          onClick={handleClick}
          {...props}
        >
          <span className="aui-copy-icon" aria-hidden="true">
            <svg
              className="aui-copy-idle size-[16px]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="9" y="9" width="11" height="11" rx="2" />
              <path d="M5 15V5a1 1 0 0 1 1-1h10" />
            </svg>
            <svg
              className="aui-copy-ok size-[16px]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M5 12.5l4.5 4.5L19 7" />
            </svg>
          </span>
          {iconOnly ? null : (
            <span className="aui-copy-label">
              <span aria-hidden={copied || undefined}>{label}</span>
              <span aria-hidden={copied ? undefined : true}>{copiedLabel}</span>
            </span>
          )}
          <SparkBurst trigger={burst} count={7} />
        </Button>
        <span role="status" className="sr-only">
          {copied ? copiedLabel : ''}
        </span>
      </>
    );
  },
);
CopyButton.displayName = 'CopyButton';
