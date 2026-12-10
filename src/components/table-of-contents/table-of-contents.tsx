import * as React from 'react';
import { cn } from '../../lib/cn';
import { prefersReducedMotion } from '../../lib/compose-refs';
import {
  resolveScroller,
  scrollProgressOf,
  scrollMaxOf,
  scrollTopOf,
  useScrollListener,
  type ScrollTarget,
} from '../../lib/scroll-target';

export interface ReadingProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The scroll container to follow (a ref), or the window (default). */
  target?: ScrollTarget;
  /** Called when the rounded percentage changes (0…100). */
  onProgressChange?: (percent: number) => void;
}

/**
 * A thin reading-progress bar. The whole deep gradient is painted and clipped to the
 * progress, so the bar deepens from left to right. Updated on scroll only, by writing one
 * custom property (no re-render).
 */
export const ReadingProgress = React.forwardRef<HTMLDivElement, ReadingProgressProps>(
  ({ target, onProgressChange, className, ...props }, ref) => {
    const fillRef = React.useRef<HTMLElement>(null);
    const last = React.useRef(-1);
    useScrollListener(target, (s) => {
      const p = scrollProgressOf(s) * 100;
      fillRef.current?.style.setProperty('--aui-rp', p.toFixed(1));
      const r = Math.round(p);
      if (r !== last.current) {
        last.current = r;
        onProgressChange?.(r);
      }
    });
    return (
      <div ref={ref} role="presentation" className={cn('aui-rp', className)} {...props}>
        <i ref={fillRef} />
      </div>
    );
  },
);
ReadingProgress.displayName = 'ReadingProgress';

export interface TocItem {
  /** The id of the heading element. */
  id: string;
  label: React.ReactNode;
  /** 2 indents the link. Defaults to 1. */
  level?: 1 | 2;
}

export interface TableOfContentsProps extends React.HTMLAttributes<HTMLElement> {
  items: readonly TocItem[];
  /** The scroll container holding the headings (a ref), or the window (default). */
  target?: ScrollTarget;
  /** Space kept above a heading when jumping to it, in px. Defaults to 8. */
  offset?: number;
  /** Called when the active heading changes. */
  onActiveChange?: (id: string) => void;
  /** Show "N% read" above the links. Defaults to true. */
  showProgress?: boolean;
  /** The progress text. Defaults to "N% read". */
  progressLabel?: (percent: number) => React.ReactNode;
  /** Accessible name of the nav landmark. Defaults to "Table of contents". */
  label?: string;
}

/**
 * A table of contents that follows the reader. An IntersectionObserver over the headings
 * (inside `target`) picks the active one; a gold bar slides to its link. Clicking a link
 * scrolls smoothly to the heading, which flashes once on arrival.
 */
export const TableOfContents = React.forwardRef<HTMLElement, TableOfContentsProps>(
  (
    {
      items,
      target,
      offset = 8,
      onActiveChange,
      showProgress = true,
      progressLabel = (p) => `${p}% read`,
      label = 'Table of contents',
      className,
      ...props
    },
    ref,
  ) => {
    const [active, setActive] = React.useState(0);
    const [percent, setPercent] = React.useState(0);
    const listRef = React.useRef<HTMLDivElement>(null);
    const indRef = React.useRef<HTMLSpanElement>(null);
    const atEnd = React.useRef(false);
    const ioActive = React.useRef(0);
    const flashToken = React.useRef(0);
    const onActive = React.useRef(onActiveChange);
    React.useLayoutEffect(() => {
      onActive.current = onActiveChange;
    });
    const ids = items.map((i) => i.id).join('|');

    // Which heading is current: the last one whose top has passed a line 15% down the
    // container. The observed zone reaches far above the container, so a heading stays
    // "intersecting" once it has passed the line, and fast jumps still cross the edge.
    React.useEffect(() => {
      const scroller = resolveScroller(target);
      if (!scroller || typeof IntersectionObserver === 'undefined') return;
      const root = scroller === window ? null : (scroller as HTMLElement);
      const headings = ids
        .split('|')
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => el != null);
      const passed = new Set<Element>();
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (e.isIntersecting) passed.add(e.target);
            else passed.delete(e.target);
          }
          let i = 0;
          headings.forEach((h, j) => {
            if (passed.has(h)) i = j;
          });
          ioActive.current = i;
          if (!atEnd.current) setActive(i);
        },
        { root, rootMargin: '100000px 0px -85% 0px', threshold: 0 },
      );
      headings.forEach((h) => io.observe(h));
      return () => io.disconnect();
    }, [target, ids]);

    // Progress, and the last heading once the end is reached (it may never reach the band).
    useScrollListener(target, (s) => {
      const p = Math.round(scrollProgressOf(s) * 100);
      setPercent(p);
      const end = scrollMaxOf(s) > 0 && scrollTopOf(s) >= scrollMaxOf(s) - 2;
      atEnd.current = end;
      setActive(end ? items.length - 1 : ioActive.current);
    });

    React.useEffect(() => {
      const id = items[active]?.id;
      if (id) onActive.current?.(id);
    }, [active, items]);

    // Slide the gold bar to the active link (measured once per change).
    React.useLayoutEffect(() => {
      const ind = indRef.current;
      const link = listRef.current?.querySelectorAll<HTMLElement>('a')[active];
      if (!ind || !link) return;
      ind.style.transform = `translateY(${link.offsetTop}px)`;
      ind.style.height = `${link.offsetHeight}px`;
    }, [active, ids]);

    const jump = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
      const scroller = resolveScroller(target);
      const heading = document.getElementById(id);
      if (!scroller || !heading) return;
      e.preventDefault();
      const top =
        scroller instanceof Window
          ? heading.getBoundingClientRect().top + scroller.scrollY - offset
          : heading.getBoundingClientRect().top -
            scroller.getBoundingClientRect().top +
            scroller.scrollTop -
            offset;
      const reduce = prefersReducedMotion();
      scroller.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
      // flash the heading once the scroll settles
      const token = ++flashToken.current;
      let done = false;
      const flash = () => {
        if (done || token !== flashToken.current) return;
        done = true;
        scroller.removeEventListener('scrollend', flash);
        const next = heading.getAttribute('data-aui-flash') === 'a' ? 'b' : 'a';
        heading.setAttribute('data-aui-flash', next);
      };
      scroller.addEventListener('scrollend', flash, { once: true });
      window.setTimeout(flash, reduce ? 0 : 700);
    };

    return (
      <nav ref={ref} aria-label={label} className={cn('aui-toc', className)} {...props}>
        {showProgress ? <div className="aui-toc-progress">{progressLabel(percent)}</div> : null}
        <div ref={listRef} className="aui-toc-list">
          <span ref={indRef} className="aui-toc-ind" aria-hidden="true" />
          {items.map((item, i) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              data-level={item.level ?? 1}
              aria-current={i === active ? 'location' : undefined}
              className="aui-toc-link"
              onClick={(e) => jump(e, item.id)}
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>
    );
  },
);
TableOfContents.displayName = 'TableOfContents';
