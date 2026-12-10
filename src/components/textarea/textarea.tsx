import * as React from 'react';
import { cn } from '../../lib/cn';
import { useFieldControlProps } from '../form-field/form-field-context';
import { fieldBase } from '../input/field-styles';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Rows shown when empty; the field never gets shorter. Defaults to 3. */
  minRows?: number;
  /** Rows the field grows to before it scrolls inside. Defaults to 8. */
  maxRows?: number;
  /** Alias for `minRows`, kept for compatibility. `minRows` wins when both are set. */
  rows?: number;
}

/* ------------------------------------------------------------------ */
/* measuring                                                            */
/* ------------------------------------------------------------------ */

const ZWSP = '​';
const MIRRORED = [
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'fontVariant',
  'fontStretch',
  'lineHeight',
  'letterSpacing',
  'wordSpacing',
  'textTransform',
  'textIndent',
  'tabSize',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
] as const;

/**
 * One hidden element per document that copies a textarea's text metrics. We measure
 * content height and the caret's line on it, so the real textarea is never set to
 * `height: auto` and its scroll position never jumps.
 */
function getMirror(doc: Document) {
  let mirror = doc.querySelector<HTMLDivElement>('div[data-aui-textarea-mirror]');
  if (!mirror) {
    mirror = doc.createElement('div');
    mirror.setAttribute('data-aui-textarea-mirror', '');
    mirror.setAttribute('aria-hidden', 'true');
    mirror.style.cssText =
      'position:absolute;left:-9999px;top:0;visibility:hidden;pointer-events:none;' +
      'white-space:pre-wrap;overflow-wrap:break-word;word-break:break-word;' +
      'box-sizing:border-box;border-style:solid;border-color:transparent;overflow:hidden;height:auto;';
    doc.body.appendChild(mirror);
  }
  return mirror;
}

interface Metrics {
  cs: CSSStyleDeclaration;
  line: number;
  padTop: number;
  /** padding + border, top and bottom */
  chromeY: number;
}

function metrics(ta: HTMLTextAreaElement): Metrics {
  const cs = getComputedStyle(ta);
  const px = (v: string) => parseFloat(v) || 0;
  const line = parseFloat(cs.lineHeight) || (px(cs.fontSize) || 13) * 1.55;
  return {
    cs,
    line,
    padTop: px(cs.paddingTop),
    chromeY:
      px(cs.paddingTop) + px(cs.paddingBottom) + px(cs.borderTopWidth) + px(cs.borderBottomWidth),
  };
}

function syncMirror(ta: HTMLTextAreaElement, m: Metrics, width: number, withBorder: boolean) {
  const mirror = getMirror(ta.ownerDocument);
  for (const k of MIRRORED) mirror.style[k] = m.cs[k];
  if (!withBorder) mirror.style.borderWidth = '0';
  mirror.style.width = `${width}px`;
  return mirror;
}

/** Sets the textarea height from its content, clamped to [minRows, maxRows]. */
function fit(ta: HTMLTextAreaElement, minRows: number, maxRows: number) {
  const m = metrics(ta);
  const mirror = syncMirror(ta, m, ta.offsetWidth, true);
  mirror.textContent = ta.value + ZWSP;
  const content = mirror.offsetHeight;
  mirror.textContent = '';
  const minH = minRows * m.line + m.chromeY;
  const maxH = Math.max(minRows, maxRows) * m.line + m.chromeY;
  ta.style.height = `${Math.ceil(Math.min(maxH, Math.max(minH, content)))}px`;
  ta.style.overflowY = content > maxH + 1 ? 'auto' : 'hidden';
}

/** Top edge (px, relative to the textarea's top) of the line the caret is on. */
function caretLineTop(ta: HTMLTextAreaElement, m: Metrics) {
  const mirror = syncMirror(ta, m, ta.clientWidth, false);
  mirror.textContent = ta.value.slice(0, ta.selectionEnd);
  const mark = ta.ownerDocument.createElement('span');
  mark.textContent = ZWSP;
  mirror.appendChild(mark);
  const row = Math.floor((mark.offsetTop - m.padTop + m.line / 2) / m.line);
  mirror.textContent = '';
  const borderTop = parseFloat(m.cs.borderTopWidth) || 0;
  return borderTop + m.padTop + row * m.line - ta.scrollTop;
}

const RET_SIZE = 15;
/** Safety net: remove the glyph even if `animationend` never fires (animations disabled). */
const RET_MAX_MS = 1600;

function ReturnGlyph({ top, onDone }: { top: number; onDone: () => void }) {
  const gid = `aui-ret${React.useId().replace(/[^\w-]/g, '')}`;
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const el = ref.current;
    el?.addEventListener('animationend', onDone);
    const t = window.setTimeout(onDone, RET_MAX_MS);
    return () => {
      el?.removeEventListener('animationend', onDone);
      window.clearTimeout(t);
    };
  }, [onDone]);
  return (
    <span
      ref={ref}
      aria-hidden="true"
      data-slot="textarea-return"
      className="aui-textarea-ret"
      style={{ top }}
    >
      <svg viewBox="0 0 16 16" focusable="false">
        <defs>
          <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1="2" y1="2" x2="14" y2="14">
            <stop offset="0" stopColor="#F9E3A3" />
            <stop offset=".3" stopColor="#E8BC55" />
            <stop offset=".55" stopColor="#C99426" />
            <stop offset=".78" stopColor="#E6B64F" />
            <stop offset="1" stopColor="#F7E09E" />
          </linearGradient>
        </defs>
        <path
          d="M13.2 2.6V8a2.4 2.4 0 0 1-2.4 2.4H3.4"
          fill="none"
          stroke={`url(#${gid})`}
          strokeWidth={1.7}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M6.4 7.3L3.2 10.4L6.4 13.5"
          fill="none"
          stroke={`url(#${gid})`}
          strokeWidth={1.7}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* component                                                            */
/* ------------------------------------------------------------------ */

/**
 * A sunken multi-line field that grows with its content from `minRows` to `maxRows`,
 * then scrolls. Pressing Enter flashes a gold return mark at the end of the new line.
 */
export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    { className, rows, minRows: minRowsProp, maxRows = 8, spellCheck = false, onInput, ...props },
    forwardedRef,
  ) => {
    const field = useFieldControlProps(props);
    const minRows = Math.max(1, minRowsProp ?? rows ?? 3);
    const max = Math.max(minRows, maxRows);
    const innerRef = React.useRef<HTMLTextAreaElement | null>(null);
    const [ret, setRet] = React.useState<{ key: number; top: number } | null>(null);
    const clearRet = React.useCallback(() => setRet(null), []);

    const setRef = React.useCallback(
      (node: HTMLTextAreaElement | null) => {
        innerRef.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef],
    );

    const refit = React.useCallback(() => {
      if (innerRef.current) fit(innerRef.current, minRows, max);
    }, [minRows, max]);

    // Controlled value changes (including programmatic set / clear) and limit changes.
    React.useLayoutEffect(refit, [refit, props.value]);

    // Width changes and late font loads change how text wraps.
    React.useEffect(() => {
      const ta = innerRef.current;
      if (!ta) return;
      let width = ta.offsetWidth;
      const ro =
        typeof ResizeObserver === 'undefined'
          ? null
          : new ResizeObserver(() => {
              if (ta.offsetWidth !== width) {
                width = ta.offsetWidth;
                refit();
              }
            });
      ro?.observe(ta);
      let alive = true;
      ta.ownerDocument.fonts?.ready.then(() => {
        if (alive) refit();
      });
      return () => {
        alive = false;
        ro?.disconnect();
      };
    }, [refit]);

    const frame = React.useRef(0);
    React.useEffect(() => () => cancelAnimationFrame(frame.current), []);

    const handleInput = (e: React.InputEvent<HTMLTextAreaElement>) => {
      onInput?.(e);
      const ta = e.currentTarget;
      fit(ta, minRows, max);
      const type = (e.nativeEvent as InputEvent).inputType;
      if (type !== 'insertLineBreak' && type !== 'insertParagraph') return;
      cancelAnimationFrame(frame.current);
      // Wait a frame so the browser has scrolled the caret into view.
      frame.current = requestAnimationFrame(() => {
        const m = metrics(ta);
        const y = caretLineTop(ta, m);
        if (y < 0 || y > ta.clientHeight - m.line / 2) return;
        setRet({ key: Date.now(), top: ta.offsetTop + y + (m.line - RET_SIZE) / 2 });
      });
    };

    return (
      <div data-slot="textarea" className="relative w-full min-w-0">
        <textarea
          ref={setRef}
          rows={minRows}
          spellCheck={spellCheck}
          onInput={handleInput}
          className={cn(
            fieldBase,
            'block resize-none overflow-y-hidden py-[9px] pr-[30px] pl-3 leading-[1.55]',
            '[scrollbar-width:thin] [scrollbar-color:rgba(201,148,38,.5)_transparent]',
            className,
          )}
          {...props}
          {...field}
        />
        {ret ? <ReturnGlyph key={ret.key} top={ret.top} onDone={clearRet} /> : null}
      </div>
    );
  },
);
Textarea.displayName = 'Textarea';
