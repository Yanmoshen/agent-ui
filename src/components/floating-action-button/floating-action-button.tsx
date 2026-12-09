import * as React from 'react';
import { cn } from '../../lib/cn';
import { PlusIcon } from '../icon/icon';

export interface FabAction {
  /** Accessible name, also shown as a tooltip beside the action. */
  label: string;
  icon: React.ReactNode;
  onSelect?: () => void;
  disabled?: boolean;
}

export interface FloatingActionButtonProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'children'
> {
  /** Text that slides out on hover; also the button's accessible name. */
  label: string;
  /** Defaults to a plus, which turns into × while the actions are open. */
  icon?: React.ReactNode;
  /** Speed-dial actions. They fan out on a quarter circle up and to the left. */
  actions?: FabAction[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Class for the positioned wrapper (fixed bottom-right by default). */
  wrapperClassName?: string;
}

const ACTION = 40;
/** Gap between neighbouring actions along the arc, edge to edge. */
const ACTION_GAP = 16;
const BASE_RADIUS = 74;

/**
 * Offsets (px, from the FAB centre) for n actions on a quarter circle from straight up
 * to straight left. The radius grows when needed so neighbours never touch.
 */
export function fabActionOffsets(n: number): { x: number; y: number }[] {
  if (n <= 0) return [];
  const step = n > 1 ? Math.PI / 2 / (n - 1) : 0;
  const needed = n > 1 ? (ACTION + ACTION_GAP) / (2 * Math.sin(step / 2)) : 0;
  const r = Math.max(BASE_RADIUS, needed);
  return Array.from({ length: n }, (_, i) => {
    const a = Math.PI / 2 + i * step;
    return { x: Math.round(Math.cos(a) * r * 10) / 10, y: -Math.round(Math.sin(a) * r * 10) / 10 };
  });
}

/**
 * The 52px round foil button for a page's main action. Hovering slides its label out.
 * With `actions` it is a speed dial: click and the + turns into ×, and the actions fan
 * out without overlapping each other or the button. Esc and outside clicks close it.
 * While open it stays a circle, even on hover.
 */
export const FloatingActionButton = React.forwardRef<HTMLButtonElement, FloatingActionButtonProps>(
  (
    {
      label,
      icon,
      actions,
      open: openProp,
      defaultOpen = false,
      onOpenChange,
      wrapperClassName,
      className,
      onClick,
      ...props
    },
    ref,
  ) => {
    const [openState, setOpenState] = React.useState(defaultOpen);
    const open = openProp ?? openState;
    const hasActions = Boolean(actions?.length);
    const wrapRef = React.useRef<HTMLDivElement>(null);
    const mainRef = React.useRef<HTMLButtonElement | null>(null);
    const menuId = React.useId();

    const setOpen = React.useCallback(
      (next: boolean) => {
        if (openProp === undefined) setOpenState(next);
        onOpenChange?.(next);
      },
      [openProp, onOpenChange],
    );

    // Esc and outside pointer close it; listeners exist only while open.
    React.useEffect(() => {
      if (!open || !hasActions) return;
      const doc = wrapRef.current?.ownerDocument ?? document;
      const onKey = (e: KeyboardEvent) => {
        if (e.key !== 'Escape') return;
        const inside = wrapRef.current?.contains(doc.activeElement);
        setOpen(false);
        if (inside) mainRef.current?.focus();
      };
      const onDown = (e: PointerEvent) => {
        if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
      };
      doc.addEventListener('keydown', onKey);
      doc.addEventListener('pointerdown', onDown);
      return () => {
        doc.removeEventListener('keydown', onKey);
        doc.removeEventListener('pointerdown', onDown);
      };
    }, [open, hasActions, setOpen]);

    const setRefs = (node: HTMLButtonElement | null) => {
      mainRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    const offsets = fabActionOffsets(actions?.length ?? 0);

    return (
      <div
        ref={wrapRef}
        data-slot="fab"
        data-state={hasActions ? (open ? 'open' : 'closed') : undefined}
        className={cn('aui-fab', wrapperClassName)}
      >
        {hasActions ? (
          <div id={menuId} role="group" aria-label={label}>
            {actions!.map((a, i) => (
              <button
                key={a.label}
                type="button"
                className="aui-fab-action focus-ring"
                aria-label={a.label}
                data-label={a.label}
                disabled={a.disabled}
                tabIndex={open ? undefined : -1}
                style={
                  {
                    '--aui-fab-x': `${offsets[i]!.x}px`,
                    '--aui-fab-y': `${offsets[i]!.y}px`,
                    '--aui-fab-delay': `${0.02 + i * 0.04}s`,
                  } as React.CSSProperties
                }
                onClick={() => {
                  a.onSelect?.();
                  setOpen(false);
                  mainRef.current?.focus();
                }}
              >
                {a.icon}
              </button>
            ))}
          </div>
        ) : null}
        <button
          ref={setRefs}
          type="button"
          className={cn('aui-fab-main focus-ring', className)}
          aria-expanded={hasActions ? open : undefined}
          aria-controls={hasActions ? menuId : undefined}
          onClick={(e) => {
            onClick?.(e);
            if (hasActions && !e.defaultPrevented) setOpen(!open);
          }}
          {...props}
        >
          {icon ?? <PlusIcon />}
          <span className="aui-fab-label">{label}</span>
        </button>
      </div>
    );
  },
);
FloatingActionButton.displayName = 'FloatingActionButton';
