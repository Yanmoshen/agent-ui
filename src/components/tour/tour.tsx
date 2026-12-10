import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { cn } from '../../lib/cn';
import { useReturnFocus } from '../../lib/use-return-focus';
import { prefersReducedMotion, useComposedRefs } from '../../lib/compose-refs';
import { useControllableState } from '../../lib/use-controllable-state';
import { useReplay } from '../../lib/use-replay';
import { useScrollGutter } from '../../lib/use-scroll-gutter';
import { Button } from '../button/button';

export interface TourStep {
  /** What to light up: a ref to the element, or a CSS selector. */
  target: React.RefObject<HTMLElement | null> | string;
  title: React.ReactNode;
  description?: React.ReactNode;
}

export interface TourLabels {
  skip: string;
  previous: string;
  next: string;
  done: string;
  /** The step count, such as "2 / 4". */
  count: (step: number, total: number) => string;
}

const DEFAULT_LABELS: TourLabels = {
  skip: 'Skip',
  previous: 'Back',
  next: 'Next',
  done: 'Done',
  count: (i, n) => `${i} / ${n}`,
};

export interface TourProps {
  steps: readonly TourStep[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The current step (0-based). */
  value?: number;
  defaultValue?: number;
  onValueChange?: (step: number) => void;
  /** Called when the last step's Done is pressed (not on Skip or Esc). */
  onFinish?: () => void;
  /** Space around the lit target, in px. Defaults to 6. */
  padding?: number;
  labels?: Partial<TourLabels>;
  className?: string;
}

const resolve = (t: TourStep['target']) =>
  typeof t === 'string' ? document.querySelector<HTMLElement>(t) : t.current;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const Gutter = () => {
  useScrollGutter(true);
  return null;
};

/**
 * A guided tour. The page dims and is blocked; a gold-ringed spotlight sits over each
 * target and glides to the next one, with a card that follows it, its arrow pointing at the
 * target. Clicking outside shakes the card. ← and → move between steps, Esc ends.
 */
export function Tour({
  steps,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  value: valueProp,
  defaultValue = 0,
  onValueChange,
  onFinish,
  padding = 6,
  labels: labelsProp,
  className,
}: TourProps) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const [step, setStep] = useControllableState({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });
  const [shake, replayShake] = useReplay();
  const returnFocus = useReturnFocus();
  const holeRef = React.useRef<HTMLDivElement>(null);
  const cardRef = React.useRef<HTMLDivElement>(null);
  // the card mounts inside a Portal one render after `open` flips; placing waits for it
  const [cardMounts, setCardMounts] = React.useState(0);
  const trackCard = React.useCallback((el: HTMLDivElement | null) => {
    if (el) setCardMounts((n) => n + 1);
  }, []);
  const cardRefs = useComposedRefs<HTMLDivElement>(cardRef, trackCard);
  const nextRef = React.useRef<HTMLButtonElement>(null);
  const moveT = React.useRef<number | undefined>(undefined);
  const n = steps.length;
  const i = clamp(step, 0, Math.max(0, n - 1));
  const current = steps[i];
  const last = i === n - 1;

  /** Put the spotlight over the target and the card next to it. Reads layout once. */
  const place = React.useCallback(() => {
    const hole = holeRef.current;
    const card = cardRef.current;
    if (!hole || !card || !current) return;
    const el = resolve(current.target);
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const W = card.offsetWidth;
    const H = card.offsetHeight;
    if (!el) {
      hole.style.cssText = `left:${vw / 2}px;top:${vh / 2}px;width:0;height:0`;
      card.style.left = `${Math.max(8, (vw - W) / 2)}px`;
      card.style.top = `${Math.max(8, (vh - H) / 2)}px`;
      card.removeAttribute('data-placement');
      return;
    }
    const r = el.getBoundingClientRect();
    hole.style.left = `${r.left - padding}px`;
    hole.style.top = `${r.top - padding}px`;
    hole.style.width = `${r.width + padding * 2}px`;
    hole.style.height = `${r.height + padding * 2}px`;
    const below = r.bottom + padding + 14 + H < vh - 8 || r.top - padding - 14 - H < 8;
    const x = clamp(r.left + r.width / 2 - W / 2, 8, Math.max(8, vw - W - 8));
    card.setAttribute('data-placement', below ? 'below' : 'above');
    card.style.left = `${x}px`;
    card.style.top = `${below ? r.bottom + padding + 12 : r.top - padding - 12 - H}px`;
    card.style.setProperty('--aui-tour-ax', `${clamp(r.left + r.width / 2 - x, 16, W - 16)}px`);
  }, [current, padding]);

  // On open and on every step: glide (for a moment), scroll the target into view, place.
  React.useLayoutEffect(() => {
    if (!open) return;
    const hole = holeRef.current;
    const card = cardRef.current;
    if (!hole || !card) return;
    const el = current ? resolve(current.target) : null;
    const first = !hole.hasAttribute('data-placed');
    if (!first) {
      hole.setAttribute('data-moving', '');
      card.setAttribute('data-moving', '');
      window.clearTimeout(moveT.current);
      moveT.current = window.setTimeout(() => {
        hole.removeAttribute('data-moving');
        card.removeAttribute('data-moving');
      }, 520);
    }
    el?.scrollIntoView({
      block: 'center',
      inline: 'nearest',
      behavior: prefersReducedMotion() || first ? 'auto' : 'smooth',
    });
    place();
    hole.setAttribute('data-placed', '');
  }, [open, i, current, place, cardMounts]);

  // Follow the target while anything scrolls or the window resizes.
  React.useEffect(() => {
    if (!open) return;
    window.addEventListener('scroll', place, { capture: true, passive: true });
    window.addEventListener('resize', place);
    return () => {
      window.removeEventListener('scroll', place, { capture: true });
      window.removeEventListener('resize', place);
    };
  }, [open, place]);

  React.useEffect(() => () => window.clearTimeout(moveT.current), []);

  const go = (to: number) => {
    if (to < 0 || to >= n) return;
    setStep(to);
    nextRef.current?.focus({ preventScroll: true });
  };
  const end = () => setOpen(false);
  const next = () => {
    if (last) {
      onFinish?.();
      end();
    } else go(i + 1);
  };

  if (!current) return null;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          className={cn('aui-tour', className)}
          onOpenAutoFocus={(e) => {
            returnFocus.capture();
            e.preventDefault();
            nextRef.current?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={returnFocus.restore}
          onPointerDown={(e) => {
            if (!cardRef.current?.contains(e.target as Node)) {
              e.preventDefault();
              replayShake();
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight') {
              e.preventDefault();
              next();
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              go(i - 1);
            }
          }}
        >
          <Gutter />
          <div ref={holeRef} className="aui-tour-hole" aria-hidden="true" />
          <div ref={cardRefs} className="aui-tour-card" data-aui-shake={shake}>
            <span className="aui-tour-arrow" aria-hidden="true" />
            <div key={i} className="aui-tour-in">
              <DialogPrimitive.Title className="aui-tour-title">
                {current.title}
              </DialogPrimitive.Title>
              {current.description != null ? (
                <DialogPrimitive.Description className="aui-tour-desc">
                  {current.description}
                </DialogPrimitive.Description>
              ) : null}
            </div>
            <div className="aui-tour-foot">
              <span className="aui-tour-count">
                {labels.count(i + 1, n)}
                <i
                  className="aui-tour-bar"
                  style={{ ['--aui-tp' as string]: ((i + 1) / n) * 100 }}
                />
              </span>
              <Button variant="ghost" size="sm" onClick={end}>
                {labels.skip}
              </Button>
              <Button variant="ghost" size="sm" disabled={i === 0} onClick={() => go(i - 1)}>
                {labels.previous}
              </Button>
              <Button ref={nextRef} size="sm" onClick={next}>
                {last ? labels.done : labels.next}
              </Button>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
