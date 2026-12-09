// Minimal hand-rolled icon set (no external icon library dependency).
// All icons inherit color via currentColor and accept standard SVG props.

const base = { fill: 'none', xmlns: 'http://www.w3.org/2000/svg' };

export const CheckIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const CheckCircleIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
    <path d="M8 12.5l2.5 2.5L16 9.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const XIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const ChevronLeftIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ChevronRightIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const EyeIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
  </svg>
);

export const EyeOffIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M3 3l18 18M10.6 10.6a3 3 0 0 0 4.24 4.24M9.36 5.3A9.7 9.7 0 0 1 12 5c6.5 0 10 7 10 7a17.9 17.9 0 0 1-3.22 4.19M6.6 6.6C4.2 8.1 2 12 2 12s3.5 7 10 7c1.2 0 2.3-.2 3.32-.6"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const ShieldCheckIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M12 3l7 3v6c0 4.5-3 7.7-7 9-4-1.3-7-4.5-7-9V6l7-3Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M9 12.5l2 2 4-4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const AlertTriangleIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M12 3.5 21.5 20h-19L12 3.5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M12 10v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" />
  </svg>
);

export const InfoIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
    <path d="M12 11v5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <circle cx="12" cy="8" r="0.9" fill="currentColor" stroke="none" />
  </svg>
);

export const FolderIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.2a2 2 0 0 1 1.5.7l1 1.3h7.3A2.5 2.5 0 0 1 21 9.5v7A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5v-9Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
  </svg>
);

export const UploadCloudIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M7 18a4.5 4.5 0 0 1-1-8.9A5.5 5.5 0 0 1 16.8 7a4 4 0 0 1 .7 7.9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12 12v7m0-7 3 3m-3-3-3 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const CameraIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <circle cx="12" cy="13.5" r="3.2" stroke="currentColor" strokeWidth="2" />
  </svg>
);

export const ImageIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="2" />
    <circle cx="8.5" cy="9.5" r="1.5" stroke="currentColor" strokeWidth="2" />
    <path d="M21 16l-5.5-5.5L4 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const MicIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <rect x="9" y="3" width="6" height="12" rx="3" stroke="currentColor" strokeWidth="2" />
    <path d="M5 11a7 7 0 0 0 14 0m-7 7v3m-4 0h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const StopIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <rect x="5" y="5" width="14" height="14" rx="2" stroke="currentColor" strokeWidth="2" />
  </svg>
);

export const LockIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <rect x="5" y="11" width="14" height="9" rx="2" stroke="currentColor" strokeWidth="2" />
    <path d="M8 11V7a4 4 0 1 1 8 0v4" stroke="currentColor" strokeWidth="2" />
  </svg>
);

export const ArrowRightIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const MenuIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const ShoppingBagIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M6 8h12l-1 12H7L6 8Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M9 8V6a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const DollarIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M12 3v18M17 7.5c0-1.9-2-3-5-3s-5 1.2-5 3 2 2.7 5 3.2 5 1.4 5 3.3-2 3-5 3-5-1.1-5-3"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const RepeatIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M4 7h13l-3-3m3 3-3 3M20 17H7l3 3m-3-3 3-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const SwapIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M7 4v13m0 0-3-3m3 3 3-3M17 20V7m0 0 3 3m-3-3-3 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const UserPlusIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <circle cx="9" cy="8" r="3.2" stroke="currentColor" strokeWidth="2" />
    <path d="M3.5 20a5.8 5.8 0 0 1 11 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M18 8v5m2.5-2.5H15.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const CompassIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
    <path d="M15 9l-2 6-6 2 2-6 6-2Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

export const MessageIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M4 5h16v11H9l-5 4V5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

export const HandshakeIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="m3 12 4-4 4 3 3-3 7 4-3 3-2.5-1.5L11 18l-4-3-4 1v-4Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

export const StarIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.2 5.9-.8L12 3.5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

export const FlagIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M5 21V4m0 0h13l-2.5 4L18 12H5" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

export const UserXIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <circle cx="9" cy="8" r="3.2" stroke="currentColor" strokeWidth="2" />
    <path d="M3.5 20a5.8 5.8 0 0 1 11 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M16.5 9.5l4 4m0-4-4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IdCardIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="2" />
    <circle cx="8.5" cy="12" r="2" stroke="currentColor" strokeWidth="2" />
    <path d="M13.5 10.5h5M13.5 13.5h5M6 16.5h5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const GridIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="2" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="2" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="2" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="2" />
  </svg>
);

export const BellIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M6 10a6 6 0 1 1 12 0c0 4 1.5 5.5 1.5 5.5h-15S6 14 6 10Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M10 18.5a2 2 0 0 0 4 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const VolumeIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M11 5 6 9H3v6h3l5 4V5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a9 9 0 0 1 0 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const HeartIcon = ({ filled, ...props }) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path
      d="M12 20.5s-7.5-4.6-9.8-9.2C.6 7.7 2.4 4.5 5.7 4A4.9 4.9 0 0 1 12 6.6 4.9 4.9 0 0 1 18.3 4c3.3.5 5.1 3.7 3.5 7.3-2.3 4.6-9.8 9.2-9.8 9.2Z"
      stroke="currentColor" strokeWidth="2" strokeLinejoin="round"
      fill={filled ? 'currentColor' : 'none'}
    />
  </svg>
);

export const SearchIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="2" />
    <path d="M20 20l-4.5-4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const PlusIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const MapPinIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M12 21s7-6.3 7-11.5A7 7 0 0 0 5 9.5C5 14.7 12 21 12 21Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <circle cx="12" cy="9.5" r="2.4" stroke="currentColor" strokeWidth="2" />
  </svg>
);

export const ClockIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
    <path d="M12 7v5.5l3.5 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const BookmarkIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M6 3.5h12v17l-6-4-6 4v-17Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

export const BoltIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M13 3 5 13.5h5.5L11 21l8-11h-5.5L13 3Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

export const TagIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M11.5 3.5H5a1.5 1.5 0 0 0-1.5 1.5v6.5a1.5 1.5 0 0 0 .44 1.06l9 9a1.5 1.5 0 0 0 2.12 0l6.5-6.5a1.5 1.5 0 0 0 0-2.12l-9-9a1.5 1.5 0 0 0-1.06-.44Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <circle cx="8.2" cy="8.2" r="1.4" stroke="currentColor" strokeWidth="2" />
  </svg>
);

export const LogOutIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const SettingsIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <circle cx="12" cy="12" r="3.2" stroke="currentColor" strokeWidth="2" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.65 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.1.35.53.63 1 .63H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1.37Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
);

export const LayersIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M12 3 3 8l9 5 9-5-9-5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M3 12l9 5 9-5M3 16l9 5 9-5" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

export const BookIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M4 4.5C4 3.7 4.7 3 5.5 3H12v18H5.5A1.5 1.5 0 0 1 4 19.5v-15Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M20 4.5C20 3.7 19.3 3 18.5 3H12v18h6.5a1.5 1.5 0 0 0 1.5-1.5v-15Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

export const LaptopIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <rect x="4" y="4.5" width="16" height="10.5" rx="1.2" stroke="currentColor" strokeWidth="2" />
    <path d="M2 19.5h20l-2-3.5H4l-2 3.5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

export const UserIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="2" />
    <path d="M4 20c0-3.3 3.6-6 8-6s8 2.7 8 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const ChevronDownIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Two stacked rows of blocks — "view as list".
export const ListIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <rect x="3.5" y="4.5" width="17" height="6" rx="1.8" stroke="currentColor" strokeWidth="2" />
    <rect x="3.5" y="13.5" width="17" height="6" rx="1.8" stroke="currentColor" strokeWidth="2" />
  </svg>
);

export const EditIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M4 20h4L19 9a2.1 2.1 0 0 0-4-4L4 16v4Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

export const TrendingUpIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M3 17l6-6 4 4 8-8M15 7h6v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* ---- added for the light shell, popovers and messaging ---- */
const stroke = { stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };

export const MoreIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <circle cx="5" cy="12" r="1.7" fill="currentColor" /><circle cx="12" cy="12" r="1.7" fill="currentColor" /><circle cx="19" cy="12" r="1.7" fill="currentColor" />
  </svg>
);

export const TrashIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m3 0-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m5 5v6m4-6v6" {...stroke} />
  </svg>
);

export const CopyIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <rect x="9" y="9" width="12" height="12" rx="2.5" {...stroke} /><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" {...stroke} />
  </svg>
);

export const BellOffIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M13.7 21a2 2 0 0 1-3.4 0M18.6 13A17 17 0 0 1 18 8a6 6 0 0 0-9.3-5M6.3 6.3A6 6 0 0 0 6 8c0 7-3 9-3 9h14M2 2l20 20" {...stroke} />
  </svg>
);

export const BanIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <circle cx="12" cy="12" r="9" {...stroke} /><path d="m5.6 5.6 12.8 12.8" {...stroke} />
  </svg>
);

export const PinIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M12 17v5M9 3h6l-1 6 3 4H7l3-4z" {...stroke} />
  </svg>
);

export const CheckDoubleIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M2 13l4 4L15 7M10 15l2 2L21 7" {...stroke} />
  </svg>
);

export const ArrowLeftIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M19 12H5m6-6-6 6 6 6" {...stroke} />
  </svg>
);

export const FilterIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M4 6h16M7 12h10M10 18h4" {...stroke} />
  </svg>
);

export const ChevronUpIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="m6 15 6-6 6 6" {...stroke} />
  </svg>
);

export const SidebarIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <rect x="3" y="4" width="18" height="16" rx="4" {...stroke} /><path d="M9 4v16" {...stroke} />
  </svg>
);

export const UndoIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" {...stroke} />
  </svg>
);

export const SendIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="m22 2-7 20-4-9-9-4zM22 2 11 13" {...stroke} />
  </svg>
);

export const ArrowDownIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M12 5v14m-6-6 6 6 6-6" {...stroke} />
  </svg>
);

export const InboxIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M22 12h-6l-2 3h-4l-2-3H2m3.5-6.9L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.1z" {...stroke} />
  </svg>
);

export const SparkIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" {...stroke} />
  </svg>
);

export const LifeBuoyIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <circle cx="12" cy="12" r="9" {...stroke} /><circle cx="12" cy="12" r="3.5" {...stroke} /><path d="m5.6 5.6 3.9 3.9m5 5 3.9 3.9m0-12.8-3.9 3.9m-5 5-3.9 3.9" {...stroke} />
  </svg>
);

export const MeetupIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <circle cx="9" cy="8" r="3.2" {...stroke} /><path d="M3 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1M16 4.5a3.2 3.2 0 0 1 0 6.1M21 20v-1a5 5 0 0 0-3.2-4.7" {...stroke} />
  </svg>
);

export const WalletIcon = (props) => (
  <svg {...base} viewBox="0 0 24 24" {...props}>
    <path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5" {...stroke} /><circle cx="17" cy="13.5" r="1.2" fill="currentColor" />
  </svg>
);
