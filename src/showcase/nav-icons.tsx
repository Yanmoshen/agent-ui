/* Line icons used by the navigation stories (not part of the library). */
const I = ({ children }: { children: React.ReactNode }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.9}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

export const CutIcon = () => (
  <I>
    <circle cx="6" cy="18" r="2.5" />
    <circle cx="18" cy="18" r="2.5" />
    <path d="M8 16.5 18 4M16 16.5 6 4" />
  </I>
);
export const PasteIcon = () => (
  <I>
    <rect x="6" y="5" width="12" height="16" rx="2" />
    <path d="M9 5V3.5h6V5" />
  </I>
);
export const LogoutIcon = () => (
  <I>
    <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10" />
  </I>
);
export const PaletteIcon = () => (
  <I>
    <path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.3-1.7-.4-1.1.3-2.3 1.5-2.3H17a4 4 0 0 0 4-4c0-5.5-4-10-9-10z" />
    <circle cx="7.5" cy="11" r="1" />
    <circle cx="10" cy="7" r="1" />
    <circle cx="15" cy="7.5" r="1" />
  </I>
);
export const MonitorIcon = () => (
  <I>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M8 20h8M12 16v4" />
  </I>
);
export const KeyboardIcon = () => (
  <I>
    <rect x="3" y="7" width="18" height="11" rx="2" />
    <path d="M7 11h.01M11 11h.01M15 11h.01M8 15h8" />
  </I>
);
export const BookIcon = () => (
  <I>
    <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" />
    <path d="M4 19V5M8 7h7" />
  </I>
);
export const MessageIcon = () => (
  <I>
    <path d="M4 5h16v11H9l-5 4z" />
  </I>
);
export const InfoIcon = () => (
  <I>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5.5M12 7.6v.01" />
  </I>
);
export const SortIcon = () => (
  <I>
    <path d="M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3" />
  </I>
);
export const LayersIcon = () => (
  <I>
    <path d="M12 3l9 5-9 5-9-5z" />
    <path d="M3 13l9 5 9-5" />
  </I>
);
export const ListIcon = () => (
  <I>
    <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />
  </I>
);
export const GridIcon = () => (
  <I>
    <rect x="4" y="4" width="7" height="7" rx="1.5" />
    <rect x="13" y="4" width="7" height="7" rx="1.5" />
    <rect x="4" y="13" width="7" height="7" rx="1.5" />
    <rect x="13" y="13" width="7" height="7" rx="1.5" />
  </I>
);
export const LayoutIcon = () => (
  <I>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M3 9h18M9 9v11" />
  </I>
);
export const SliderIcon = () => (
  <I>
    <path d="M4 12h16" />
    <circle cx="14" cy="12" r="3" />
  </I>
);
export const DrawerIcon = () => (
  <I>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M14 4v16" />
  </I>
);
export const MaximizeIcon = () => (
  <I>
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </I>
);
export const FileIcon = () => (
  <I>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5" />
  </I>
);
export const SaveIcon = () => (
  <I>
    <path d="M5 4h11l3 3v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z" />
    <path d="M8 4v5h7V4M8 20v-6h8v6" />
  </I>
);
export const OpenIcon = () => (
  <I>
    <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1H7l-4 9z" />
    <path d="M3 19l3-8h17l-3 8z" />
  </I>
);
export const ExportIcon = () => (
  <I>
    <path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
  </I>
);
export const BoldIcon = () => (
  <I>
    <path d="M7 4h6a4 4 0 0 1 0 8H7zM7 12h7a4 4 0 0 1 0 8H7z" />
  </I>
);
export const ItalicIcon = () => (
  <I>
    <path d="M19 4h-9M14 20H5M15 4L9 20" />
  </I>
);
export const UnderlineIcon = () => (
  <I>
    <path d="M7 4v7a5 5 0 0 0 10 0V4M5 20h14" />
  </I>
);
export const CodeIcon = () => (
  <I>
    <path d="M8 8l-4 4 4 4M16 8l4 4-4 4" />
  </I>
);
