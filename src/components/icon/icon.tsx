import * as React from 'react';
import { cn } from '../../lib/cn';

/*
 * Line icons from the approved prototype (agent-ui-p3-basics), drawn on a 24×24 grid.
 *
 * Every icon is its own named export built by `createIcon`, marked pure, so a bundler
 * keeps only the icons an app imports.
 *
 * Foil strokes use a gradient whose id is unique per instance (React.useId), so icons
 * work in any number, inside shadow roots and in isolated subtrees, with no shared
 * <defs> to mount. The stop colours are CSS variables (`--aui-icon-foil-1…4`), so the
 * stroke turns a deeper gold in the light theme and the bright foil in the dark one.
 */

export interface IconProps extends Omit<React.SVGProps<SVGSVGElement>, 'ref'> {
  /** Width and height in px. Defaults to 18; inside a Button or IconTile the container sizes it. */
  size?: number | string;
  /** Stroke width in grid units. Defaults to 1.8. */
  strokeWidth?: number | string;
  /** Draw the stroke in the gold-foil gradient. */
  foil?: boolean;
  /** Redraw the lines when the icon (or its direct parent) is hovered. */
  redraw?: boolean;
  /** Accessible name. Without it the icon is decorative and hidden from assistive tech. */
  title?: string;
}

export type IconComponent = React.ForwardRefExoticComponent<
  IconProps & React.RefAttributes<SVGSVGElement>
>;

const DEFAULT_SIZE = 18;

/** Builds an icon component from SVG children drawn on a 24×24 grid. */
export function createIcon(name: string, children: React.ReactNode): IconComponent {
  const Icon = React.forwardRef<SVGSVGElement, IconProps>(
    (
      { size, strokeWidth = 1.8, foil = false, redraw = false, title, className, style, ...props },
      ref,
    ) => {
      const uid = React.useId().replace(/[^\w-]/g, '');
      const gid = `aui-foil-${uid}`;
      const labelled = Boolean(title || props['aria-label'] || props['aria-labelledby']);
      return (
        <svg
          ref={ref}
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          width={DEFAULT_SIZE}
          height={DEFAULT_SIZE}
          fill="none"
          stroke={foil ? `url(#${gid})` : 'currentColor'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          focusable="false"
          role={labelled ? 'img' : undefined}
          aria-hidden={labelled ? undefined : true}
          data-icon={name}
          data-redraw={redraw ? '' : undefined}
          className={cn('aui-icon', className)}
          // An explicit size wins over container sizing (Button, IconTile); the default does not.
          style={size != null ? { width: size, height: size, ...style } : style}
          {...props}
        >
          {title ? <title>{title}</title> : null}
          {foil ? (
            <defs>
              <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="24" y2="24">
                <stop offset="0" style={{ stopColor: 'var(--aui-icon-foil-1, #f9e3a3)' }} />
                <stop offset=".38" style={{ stopColor: 'var(--aui-icon-foil-2, #e8bc55)' }} />
                <stop offset=".65" style={{ stopColor: 'var(--aui-icon-foil-3, #c99426)' }} />
                <stop offset="1" style={{ stopColor: 'var(--aui-icon-foil-4, #f7e09e)' }} />
              </linearGradient>
            </defs>
          ) : null}
          {children}
        </svg>
      );
    },
  );
  Icon.displayName = `${name}Icon`;
  return Icon;
}

/* ------------------------------------------------------------------ */
/* the 24-icon set                                                      */
/* ------------------------------------------------------------------ */

export const HomeIcon = /* @__PURE__ */ createIcon(
  'Home',
  <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
);
export const SearchIcon = /* @__PURE__ */ createIcon(
  'Search',
  <>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </>,
);
export const BellIcon = /* @__PURE__ */ createIcon(
  'Bell',
  <>
    <path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z" />
    <path d="M10 20a2 2 0 0 0 4 0" />
  </>,
);
export const UserIcon = /* @__PURE__ */ createIcon(
  'User',
  <>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </>,
);
export const HeartIcon = /* @__PURE__ */ createIcon(
  'Heart',
  <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
);
export const StarIcon = /* @__PURE__ */ createIcon(
  'Star',
  <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
);
export const ChatIcon = /* @__PURE__ */ createIcon(
  'Chat',
  <>
    <path d="M4 5h16v11H9l-5 4z" />
    <path d="M8 9.5h8M8 12.5h5" />
  </>,
);
export const CalendarIcon = /* @__PURE__ */ createIcon(
  'Calendar',
  <>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </>,
);
export const FolderIcon = /* @__PURE__ */ createIcon(
  'Folder',
  <path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />,
);
export const MailIcon = /* @__PURE__ */ createIcon(
  'Mail',
  <>
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="M3 7l9 6 9-6" />
  </>,
);
export const LinkIcon = /* @__PURE__ */ createIcon(
  'Link',
  <>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
    <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  </>,
);
export const DownloadIcon = /* @__PURE__ */ createIcon(
  'Download',
  <path d="M12 4v11M7 10l5 5 5-5M4 20h16" />,
);
export const UploadIcon = /* @__PURE__ */ createIcon(
  'Upload',
  <path d="M12 20V9M7 14l5-5 5 5M4 4h16" />,
);
export const TrashIcon = /* @__PURE__ */ createIcon(
  'Trash',
  <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
);
export const EditIcon = /* @__PURE__ */ createIcon(
  'Edit',
  <>
    <path d="M4 20h4L19 9l-4-4L4 16z" />
    <path d="M13 7l4 4" />
  </>,
);
export const SettingsIcon = /* @__PURE__ */ createIcon(
  'Settings',
  <>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </>,
);
export const ClockIcon = /* @__PURE__ */ createIcon(
  'Clock',
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </>,
);
export const LockIcon = /* @__PURE__ */ createIcon(
  'Lock',
  <>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </>,
);
export const GlobeIcon = /* @__PURE__ */ createIcon(
  'Globe',
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
  </>,
);
export const ChartIcon = /* @__PURE__ */ createIcon(
  'Chart',
  <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
);
export const BoltIcon = /* @__PURE__ */ createIcon('Bolt', <path d="M13 2 4 14h7l-1 8 9-12h-7z" />);
export const FilterIcon = /* @__PURE__ */ createIcon(
  'Filter',
  <path d="M3 5h18l-7 8v6l-4 2v-8z" />,
);
export const SparkleIcon = /* @__PURE__ */ createIcon(
  'Sparkle',
  <>
    <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
    <path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />
  </>,
);
export const CartIcon = /* @__PURE__ */ createIcon(
  'Cart',
  <>
    <circle cx="9" cy="20" r="1.5" />
    <circle cx="18" cy="20" r="1.5" />
    <path d="M2 3h3l2.7 12h11.6L22 7H6.2" />
  </>,
);

/* ------------------------------------------------------------------ */
/* utility icons the components use (also exported)                    */
/* ------------------------------------------------------------------ */

export const PlusIcon = /* @__PURE__ */ createIcon('Plus', <path d="M12 5v14M5 12h14" />);
export const CloseIcon = /* @__PURE__ */ createIcon('Close', <path d="M6 6l12 12M18 6 6 18" />);
export const CheckIcon = /* @__PURE__ */ createIcon('Check', <path d="M5 12.5l4.5 4.5L19 7" />);
export const ChevronDownIcon = /* @__PURE__ */ createIcon('ChevronDown', <path d="M6 9l6 6 6-6" />);
export const CopyIcon = /* @__PURE__ */ createIcon(
  'Copy',
  <>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V5a1 1 0 0 1 1-1h10" />
  </>,
);
export const ShareIcon = /* @__PURE__ */ createIcon(
  'Share',
  <>
    <circle cx="18" cy="5" r="2.5" />
    <circle cx="6" cy="12" r="2.5" />
    <circle cx="18" cy="19" r="2.5" />
    <path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4" />
  </>,
);
export const ArrowRightIcon = /* @__PURE__ */ createIcon(
  'ArrowRight',
  <path d="M5 12h14M13 6l6 6-6 6" />,
);
export const ArrowUpRightIcon = /* @__PURE__ */ createIcon(
  'ArrowUpRight',
  <path d="M7 17 17 7M8 7h9v9" />,
);
export const SunIcon = /* @__PURE__ */ createIcon(
  'Sun',
  <>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </>,
);
export const MoonIcon = /* @__PURE__ */ createIcon(
  'Moon',
  <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
);
export const DocumentIcon = /* @__PURE__ */ createIcon(
  'Document',
  <>
    <path d="M6 3h8l4 4v14H6z" />
    <path d="M14 3v4h4M9 13h6M9 17h4" />
  </>,
);
export const TableIcon = /* @__PURE__ */ createIcon(
  'Table',
  <>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M3 10h18M3 15h18M9 4v16" />
  </>,
);
export const ImageIcon = /* @__PURE__ */ createIcon(
  'Image',
  <>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="9" cy="10" r="2" />
    <path d="M21 16l-5-5-9 9" />
  </>,
);
export const QrCodeIcon = /* @__PURE__ */ createIcon(
  'QrCode',
  <>
    <rect x="3" y="3" width="7" height="7" rx="1" />
    <rect x="14" y="3" width="7" height="7" rx="1" />
    <rect x="3" y="14" width="7" height="7" rx="1" />
    <path d="M14 14h3v3M21 14v.01M17 21h4v-4M14 18v3" />
  </>,
);
export const AlignLeftIcon = /* @__PURE__ */ createIcon(
  'AlignLeft',
  <path d="M4 6h16M4 12h10M4 18h13" />,
);
export const AlignCenterIcon = /* @__PURE__ */ createIcon(
  'AlignCenter',
  <path d="M4 6h16M7 12h10M5.5 18h13" />,
);
export const AlignRightIcon = /* @__PURE__ */ createIcon(
  'AlignRight',
  <path d="M4 6h16M10 12h10M7 18h13" />,
);
export const UndoIcon = /* @__PURE__ */ createIcon(
  'Undo',
  <>
    <path d="M9 14 4 9l5-5" />
    <path d="M4 9h10a6 6 0 0 1 0 12h-3" />
  </>,
);
export const RedoIcon = /* @__PURE__ */ createIcon(
  'Redo',
  <>
    <path d="M15 14l5-5-5-5" />
    <path d="M20 9H10a6 6 0 0 0 0 12h3" />
  </>,
);
export const HistoryIcon = /* @__PURE__ */ createIcon(
  'History',
  <>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5M12 7v5l3 2" />
  </>,
);

/** The 24 icons of the set, in the prototype's order (for galleries and pickers). */
export const iconSet = {
  home: HomeIcon,
  search: SearchIcon,
  bell: BellIcon,
  user: UserIcon,
  heart: HeartIcon,
  star: StarIcon,
  chat: ChatIcon,
  calendar: CalendarIcon,
  folder: FolderIcon,
  mail: MailIcon,
  link: LinkIcon,
  download: DownloadIcon,
  upload: UploadIcon,
  trash: TrashIcon,
  edit: EditIcon,
  settings: SettingsIcon,
  clock: ClockIcon,
  lock: LockIcon,
  globe: GlobeIcon,
  chart: ChartIcon,
  bolt: BoltIcon,
  filter: FilterIcon,
  sparkle: SparkleIcon,
  cart: CartIcon,
} as const;
