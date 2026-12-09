import * as ToastPrimitive from '@radix-ui/react-toast';
import * as React from 'react';
import { cn } from '../../lib/cn';
import { getDustField, rnd, type DustField, type SpawnOptions } from './dust-field';

/*
 * Toast — "gold-dust writing" (金粉写字).
 *
 * The card fades in, its icon draws itself in a burst of dust, then the title and
 * the description are written left to right by a moving mask edge with a gold copy
 * glowing just behind the pen. About 1.6s in, each status adds its flourish; on
 * close the card dissolves into dust blown to the upper right. Radix Toast keeps
 * all of the behaviour (timer, hover pause, swipe, keyboard, live region); the
 * writing is visual only, so screen readers get the real text at once.
 */

export type ToastVariant = 'default' | 'success' | 'error' | 'warning' | 'info';

/** Default time on screen, ms. */
export const TOAST_DURATION = 5600;

/* ------------------------------------------------------------------ */
/* provider / viewport                                                  */
/* ------------------------------------------------------------------ */

export type ToastProviderProps = ToastPrimitive.ToastProviderProps;

/** Wrap your app (or the part that shows toasts) once. Owns the shared dust canvas. */
export function ToastProvider({ duration = TOAST_DURATION, ...props }: ToastProviderProps) {
  React.useEffect(() => {
    const field = getDustField(document);
    field.retain();
    return () => field.release();
  }, []);
  return <ToastPrimitive.Provider duration={duration} {...props} />;
}

export const ToastViewport = React.forwardRef<
  React.ComponentRef<typeof ToastPrimitive.Viewport>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Viewport>
>(({ className, ...props }, ref) => (
  <ToastPrimitive.Viewport
    ref={ref}
    className={cn(
      'fixed right-0 bottom-0 z-[100] m-0 box-border flex max-h-screen w-full max-w-[420px] list-none flex-col items-end gap-2 p-4 outline-none',
      className,
    )}
    {...props}
  />
));
ToastViewport.displayName = 'ToastViewport';

/* ------------------------------------------------------------------ */
/* effects                                                              */
/* ------------------------------------------------------------------ */

type PalKey = 'ok' | 'bad' | 'warn' | 'info';
const PAL: Record<'dark' | 'light', Record<PalKey, string[]>> = {
  dark: {
    ok: ['#F9E3A3', '#E8BC55', '#FFF3C9', '#C99426'],
    bad: ['#F3D58A', '#E8BC55', '#F38A82', '#E5484D'],
    warn: ['#F8A66B', '#FFC48A', '#F3D58A', '#E8BC55'],
    info: ['#8DB4F5', '#BFD3FA', '#F3D58A', '#E8BC55'],
  },
  light: {
    ok: ['#C99426', '#E2B24C', '#B8862A', '#D9A23A'],
    bad: ['#C99426', '#D9A23A', '#E5484D', '#C2362F'],
    warn: ['#EA7A2E', '#D9782A', '#C99426', '#E2B24C'],
    info: ['#3B82F6', '#5B95F2', '#C99426', '#E2B24C'],
  },
};
const DEBRIS = ['#E5484D', '#F38A82', '#C2362F'];
const PAL_KEY: Record<ToastVariant, PalKey> = {
  default: 'ok',
  success: 'ok',
  error: 'bad',
  warning: 'warn',
  info: 'info',
};
/** Title and body writing windows, ms after mount. Further lines follow the body. */
const WINDOWS: [number, number][] = [
  [300, 760],
  [700, 1500],
];
const FLOURISH_AT = 1600;
const ICON_AT = 150;
const PEN = 34;
/** Dust sprayed from the pen edge, particles per second per line being written. */
const PEN_RATE = 90;

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]!;

/** Dark if the nearest theme scope (`.dark` / `.light` / `[data-theme]`) is dark. */
export function isDarkTheme(el: Element) {
  const scope = el.closest(".dark, .light, [data-theme='dark'], [data-theme='light']");
  if (!scope) return false;
  const theme = scope.getAttribute('data-theme');
  if (theme === 'dark' || theme === 'light') return theme === 'dark';
  return scope.classList.contains('dark');
}

export function prefersReducedMotion(el: Element) {
  if (el.closest('[data-aui-reduced-motion]')) return true;
  const win = el.ownerDocument.defaultView;
  return Boolean(win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

interface Line {
  el: HTMLElement;
  win: [number, number];
  /** cached geometry, client px */
  x: number;
  y: number;
  w: number;
  h: number;
  acc: number;
}

/**
 * Wires up one mounted toast: CSS does the writing, icon draw, sheen, shake and
 * dissolve; this sets the attributes that start them and sprays canvas dust from
 * geometry measured outside the frame loop. The ticker lives only for the first
 * ~1.7s and during the dissolve. Returns a cleanup.
 */
function startToastFx(li: HTMLElement, variant: ToastVariant): () => void {
  if (prefersReducedMotion(li)) {
    li.dataset.motion = 'reduce';
    return () => {};
  }
  const doc = li.ownerDocument;
  const win = doc.defaultView ?? window;
  const field: DustField = getDustField(doc);
  const dark = isDarkTheme(li);
  const pal = PAL[dark ? 'dark' : 'light'][PAL_KEY[variant]];
  const spawn = (x: number, y: number, o: Omit<SpawnOptions, 'c'> & { c?: string } = {}) => {
    if (visible) field.spawn(x, y, { ...o, c: o.c ?? pick(pal) }, dark);
  };

  const lines: Line[] = Array.from(li.querySelectorAll<HTMLElement>('.aui-toast-ln'), (el, i) => {
    const w: [number, number] = WINDOWS[i] ?? [700 + (i - 1) * 400, 1500 + (i - 1) * 400];
    el.style.setProperty('--aui-delay', `${w[0]}ms`);
    el.style.setProperty('--aui-dur', `${w[1] - w[0]}ms`);
    return { el, win: w, x: 0, y: 0, w: 0, h: 0, acc: 0 };
  });
  const icon = li.querySelector<HTMLElement>('.aui-toast-icon');
  const card = { x: 0, y: 0, width: 0, height: 0 };
  const ic = { x: 0, y: 0, width: 0, height: 0 };

  /* All layout reads happen here: at mount, on resize / scroll, and when fonts load. */
  const measure = () => {
    const r = li.getBoundingClientRect();
    Object.assign(card, { x: r.x, y: r.y, width: r.width, height: r.height });
    const ir = (icon ?? li).getBoundingClientRect();
    Object.assign(ic, { x: ir.x, y: ir.y, width: ir.width, height: ir.height });
    for (const L of lines) {
      const lr = L.el.getBoundingClientRect();
      const w = L.el.querySelector('.aui-toast-w')?.getBoundingClientRect().width ?? lr.width;
      L.x = lr.x;
      L.y = lr.y;
      L.h = lr.height;
      if (w !== L.w) {
        L.w = w;
        L.el.style.setProperty('--aui-w', `${w}px`);
      }
    }
    field.setEmitter(li, card);
  };
  measure();
  li.dataset.writing = '';

  let visible = true;
  const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
  ro?.observe(li);
  if (li.parentElement) ro?.observe(li.parentElement);
  const io =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver((entries) => {
          visible = entries[entries.length - 1]!.isIntersecting;
        });
  io?.observe(li);
  win.addEventListener('resize', measure);
  win.addEventListener('scroll', measure, { capture: true, passive: true });
  let alive = true;
  doc.fonts?.ready.then(() => alive && measure());

  const timers: number[] = [];
  const later = (ms: number, fn: () => void) => timers.push(win.setTimeout(fn, ms));
  const centre = () => ({ x: ic.x + ic.width / 2, y: ic.y + ic.height / 2 });

  const flourish = () => {
    if (variant === 'success') {
      li.dataset.sheen = '';
      later(750, () => delete li.dataset.sheen);
      const { x, y } = centre();
      for (let i = 0; i < 9; i++)
        spawn(x, y, { vx: rnd(-50, 50), vy: rnd(-50, 30), life: rnd(0.4, 0.9) });
    } else if (variant === 'error') {
      li.dataset.flourish = 'shake';
      const body = lines[1] ?? lines[0];
      if (!body) return;
      for (let i = 0; i < 17; i++)
        spawn(body.x + rnd(0, body.w), body.y + body.h - 2, {
          vx: rnd(-10, 10),
          vy: rnd(5, 30),
          g: 220,
          life: rnd(0.6, 1.1),
          r: rnd(0.7, 1.6),
          c: pick(DEBRIS),
        });
    } else if (variant === 'info') {
      const { x, y } = centre();
      for (let i = 0; i < 7; i++)
        spawn(x, y, { vx: rnd(-40, 40), vy: rnd(-40, 40), life: rnd(0.4, 0.8) });
    }
  };

  /* Writing phase ticker: dust only — the text itself is revealed by CSS. */
  let t = 0;
  let iconOn = false;
  const writeEnd = Math.max(...lines.map((L) => L.win[1]), 0);
  const tick = (dt: number) => {
    t += dt;
    if (!iconOn && t > ICON_AT) {
      iconOn = true;
      for (let i = 0; i < 13; i++)
        spawn(ic.x + rnd(-6, ic.width + 6), ic.y + rnd(-4, ic.height + 4), {
          vx: rnd(-20, 20),
          vy: rnd(-20, 20),
        });
    }
    for (const L of lines) {
      const [a, b] = L.win;
      if (t <= a || t >= b) continue;
      const p = ((t - a) / (b - a)) * (L.w + PEN);
      L.acc += (dt / 1000) * PEN_RATE;
      for (; L.acc >= 1; L.acc--) spawn(L.x + Math.min(p, L.w) + rnd(-2, 3), L.y + rnd(1, L.h - 1));
    }
    if (t > FLOURISH_AT) {
      field.remove(tick);
      flourish();
    }
  };
  field.add(tick);
  // The mask is only needed while writing; drop it afterwards.
  later(writeEnd + 120, () => delete li.dataset.writing);

  /* Dissolve: CSS moves the mask; dust follows the same edge from the cached rect. */
  let dissolve: ((dt: number) => void) | null = null;
  const close = () => {
    if (dissolve) return;
    field.remove(tick);
    measure(); // one read at the moment it starts closing (it may have been swiped)
    const r = { ...card };
    const D = li.dataset.exit === 'fast' ? 420 : 950;
    let ct = 0;
    dissolve = (dt) => {
      ct += dt;
      const k = Math.min(1, ct / D);
      const fx = r.x + (-44 + k * (r.width + 44)) + 40;
      if (fx > r.x && fx < r.x + r.width)
        for (let i = 0; i < 3; i++)
          spawn(fx + rnd(-6, 6), r.y + rnd(2, r.height - 2), {
            vx: rnd(30, 110),
            vy: rnd(-55, -5),
            life: rnd(0.6, 1.2),
            r: rnd(0.6, 1.9),
          });
      if (k >= 1 && dissolve) field.remove(dissolve);
    };
    field.add(dissolve);
  };
  const mo = new MutationObserver(() => {
    if (li.dataset.state === 'closed') close();
  });
  mo.observe(li, { attributes: true, attributeFilter: ['data-state'] });

  return () => {
    alive = false;
    mo.disconnect();
    ro?.disconnect();
    io?.disconnect();
    win.removeEventListener('resize', measure);
    win.removeEventListener('scroll', measure, { capture: true });
    field.remove(tick);
    if (dissolve) field.remove(dissolve);
    field.removeEmitter(li);
    timers.forEach((id) => win.clearTimeout(id));
  };
}

/* ------------------------------------------------------------------ */
/* toast                                                                */
/* ------------------------------------------------------------------ */

interface ToastContextValue {
  variant: ToastVariant;
  /** The user dismissed this toast: use the quick dissolve. */
  markFast: () => void;
}
const ToastContext = React.createContext<ToastContextValue>({
  variant: 'default',
  markFast: () => {},
});

export interface ToastProps extends React.ComponentPropsWithoutRef<typeof ToastPrimitive.Root> {
  /** Icon, dust palette and flourish. `default` is gold with no flourish. */
  variant?: ToastVariant;
}

/**
 * A card that writes itself in gold dust. Compose with ToastIcon and a column of
 * ToastTitle + ToastDescription (wrap the two in a `<div>`), plus ToastAction / ToastClose.
 */
export const Toast = React.forwardRef<React.ComponentRef<typeof ToastPrimitive.Root>, ToastProps>(
  (
    {
      className,
      variant = 'default',
      open,
      onOpenChange,
      onSwipeEnd,
      onEscapeKeyDown,
      children,
      ...props
    },
    ref,
  ) => {
    // Quick (420ms) dissolve when the user dismisses it or the app pushes it out;
    // the full 950ms when the timer runs out.
    const [fast, setFast] = React.useState(false);
    const [requested, setRequested] = React.useState(false);
    const [prevOpen, setPrevOpen] = React.useState(open);
    if (open !== prevOpen) {
      setPrevOpen(open);
      if (open) {
        setFast(false);
        setRequested(false);
      }
    }
    const pushedOut = open === false && !requested;

    const setRef = React.useCallback(
      (node: HTMLLIElement | null) => {
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
        if (!node) return;
        const stop = startToastFx(node, variant);
        return () => {
          stop();
          if (typeof ref === 'function') ref(null);
          else if (ref) ref.current = null;
        };
      },
      [ref, variant],
    );

    const ctx = React.useMemo<ToastContextValue>(
      () => ({ variant, markFast: () => setFast(true) }),
      [variant],
    );

    return (
      <ToastContext.Provider value={ctx}>
        <ToastPrimitive.Root
          ref={setRef}
          open={open}
          data-variant={variant}
          data-exit={fast || pushedOut ? 'fast' : undefined}
          onOpenChange={(o) => {
            if (!o) setRequested(true);
            onOpenChange?.(o);
          }}
          onSwipeEnd={(e) => {
            onSwipeEnd?.(e);
            setFast(true);
          }}
          onEscapeKeyDown={(e) => {
            onEscapeKeyDown?.(e);
            if (!e.defaultPrevented) setFast(true);
          }}
          className={cn(
            'aui-toast pointer-events-auto relative box-border flex w-[300px] max-w-full items-start gap-2.5 rounded-[10px] px-3.5 py-3 font-aui text-[13px] leading-normal text-fg shadow-toast [background:var(--aui-toast-bg)]',
            'data-[swipe=cancel]:translate-x-0 data-[swipe=cancel]:transition-transform data-[swipe=end]:translate-x-(--radix-toast-swipe-end-x) data-[swipe=move]:translate-x-(--radix-toast-swipe-move-x)',
            className,
          )}
          {...props}
        >
          {children}
        </ToastPrimitive.Root>
      </ToastContext.Provider>
    );
  },
);
Toast.displayName = 'Toast';

/* ------------------------------------------------------------------ */
/* parts                                                                */
/* ------------------------------------------------------------------ */

function StatusIcon({ variant }: { variant: ToastVariant }) {
  const gid = `aui-toast-foil${React.useId().replace(/[^\w-]/g, '')}`;
  const stroke = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <svg viewBox="0 0 24 24" focusable="false">
      {variant === 'error' ? (
        <path
          className="aui-toast-stroke"
          pathLength={100}
          d="M7 7l10 10M17 7L7 17"
          stroke="#E5484D"
          strokeWidth={2.2}
          {...stroke}
        />
      ) : variant === 'warning' ? (
        <>
          <path
            className="aui-toast-stroke"
            pathLength={100}
            d="M12 4.5v9"
            stroke="#EA7A2E"
            strokeWidth={2.4}
            {...stroke}
          />
          <circle cx={12} cy={18.2} r={1.5} fill="#EA7A2E" />
        </>
      ) : variant === 'info' ? (
        <>
          <circle cx={12} cy={5.8} r={1.5} fill="#3B82F6" />
          <path
            className="aui-toast-stroke"
            pathLength={100}
            d="M12 10v8.5"
            stroke="#3B82F6"
            strokeWidth={2.4}
            {...stroke}
          />
        </>
      ) : (
        <>
          <defs>
            <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1="3" y1="3" x2="21" y2="21">
              <stop offset="0" stopColor="#F9E3A3" />
              <stop offset=".3" stopColor="#E8BC55" />
              <stop offset=".55" stopColor="#C99426" />
              <stop offset=".78" stopColor="#E6B64F" />
              <stop offset="1" stopColor="#F7E09E" />
            </linearGradient>
          </defs>
          <path
            className="aui-toast-stroke"
            pathLength={100}
            d="M5.5 12.5l4 4 9-9.5"
            stroke={`url(#${gid})`}
            strokeWidth={2.2}
            {...stroke}
          />
        </>
      )}
    </svg>
  );
}

/** The status icon (drawn with a stroke). Pass children to use your own icon. */
export const ToastIcon = React.forwardRef<HTMLSpanElement, React.HTMLAttributes<HTMLSpanElement>>(
  ({ className, children, ...props }, ref) => {
    const { variant } = React.useContext(ToastContext);
    return (
      <span
        ref={ref}
        aria-hidden="true"
        data-slot="toast-icon"
        className={cn('aui-toast-icon [&_svg]:size-full', className)}
        {...props}
      >
        {children ?? <StatusIcon variant={variant} />}
      </span>
    );
  },
);
ToastIcon.displayName = 'ToastIcon';

/** Real text plus an aria-hidden gold copy that glows behind the pen edge. */
function Written({ children }: { children: React.ReactNode }) {
  return (
    <>
      <span className="aui-toast-w">{children}</span>
      <span className="aui-toast-g" aria-hidden="true" data-radix-toast-announce-exclude="">
        {children}
      </span>
    </>
  );
}

export const ToastTitle = React.forwardRef<
  React.ComponentRef<typeof ToastPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Title>
>(({ className, children, ...props }, ref) => (
  <ToastPrimitive.Title
    ref={ref}
    className={cn('aui-toast-ln text-[13.5px] font-[650]', className)}
    {...props}
  >
    <Written>{children}</Written>
  </ToastPrimitive.Title>
));
ToastTitle.displayName = 'ToastTitle';

export const ToastDescription = React.forwardRef<
  React.ComponentRef<typeof ToastPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Description>
>(({ className, children, ...props }, ref) => (
  <ToastPrimitive.Description
    ref={ref}
    className={cn('aui-toast-ln mt-px text-xs text-fg-muted', className)}
    {...props}
  >
    <Written>{children}</Written>
  </ToastPrimitive.Description>
));
ToastDescription.displayName = 'ToastDescription';

const toastButton =
  'inline-flex h-7 shrink-0 cursor-pointer items-center justify-center gap-1.5 self-center rounded-control border-0 bg-transparent px-2.5 font-aui text-xs leading-none font-[550] whitespace-nowrap text-ink outline-none transition-colors duration-180 hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink [&_svg]:size-3.5';

export const ToastAction = React.forwardRef<
  React.ComponentRef<typeof ToastPrimitive.Action>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Action>
>(({ className, onClick, ...props }, ref) => {
  const { markFast } = React.useContext(ToastContext);
  return (
    <ToastPrimitive.Action
      ref={ref}
      className={cn(toastButton, className)}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) markFast();
      }}
      {...props}
    />
  );
});
ToastAction.displayName = 'ToastAction';

export const ToastClose = React.forwardRef<
  React.ComponentRef<typeof ToastPrimitive.Close>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitive.Close>
>(({ className, children, onClick, ...props }, ref) => {
  const { markFast } = React.useContext(ToastContext);
  return (
    <ToastPrimitive.Close
      ref={ref}
      aria-label={props['aria-label'] ?? 'Close'}
      className={cn(toastButton, '-my-1 -mr-1.5 w-7 px-0 text-fg-faint hover:text-fg', className)}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) markFast();
      }}
      {...props}
    >
      {children ?? (
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="fill-none stroke-current stroke-2 [stroke-linecap:round]"
        >
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      )}
    </ToastPrimitive.Close>
  );
});
ToastClose.displayName = 'ToastClose';
