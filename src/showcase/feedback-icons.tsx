/* Line icons used by the feedback stories (not part of the library). */
const I = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <svg
    className={className}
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

export const MegaphoneIcon = () => (
  <I>
    <path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" />
  </I>
);
export const ClockLineIcon = () => (
  <I>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </I>
);
export const TagLineIcon = () => (
  <I>
    <path d="M20 12l-8 8-9-9V3h8z" />
    <circle cx="7.5" cy="7.5" r="1.5" />
  </I>
);
export const FilterLineIcon = () => (
  <I>
    <path d="M4 5h16l-6 8v5l-4 2v-7z" />
  </I>
);
export const UploadLineIcon = () => (
  <I>
    <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
  </I>
);
export const FileLineIcon = () => (
  <I>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5" />
  </I>
);
export const SaveLineIcon = () => (
  <I>
    <path d="M5 4h11l3 3v12a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" />
    <path d="M8 4v5h7V4M8 20v-6h8v6" />
  </I>
);
export const RefreshLineIcon = () => (
  <I>
    <path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" />
  </I>
);
export const BulbIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path
      pathLength={1}
      d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"
    />
  </svg>
);
export const PenIcon = () => (
  <I>
    <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
  </I>
);
export const TrashLineIcon = () => (
  <I>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
  </I>
);
export const MegaphoneSmallIcon = () => (
  <I>
    <path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7" />
  </I>
);
