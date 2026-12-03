const base = {
  viewBox: '0 0 20 20',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

const icon = (children) =>
  function Icon({ className = 'h-4 w-4' }) {
    return (
      <svg {...base} className={className}>
        {children}
      </svg>
    );
  };

export const GripIcon = icon(
  <>
    <circle cx="7.5" cy="5" r="0.8" />
    <circle cx="12.5" cy="5" r="0.8" />
    <circle cx="7.5" cy="10" r="0.8" />
    <circle cx="12.5" cy="10" r="0.8" />
    <circle cx="7.5" cy="15" r="0.8" />
    <circle cx="12.5" cy="15" r="0.8" />
  </>,
);
export const PlusIcon = icon(<path d="M10 4v12M4 10h12" />);
export const PencilIcon = icon(<path d="M13.5 4.5l2 2L7 15l-3 1 1-3 8.5-8.5z" />);
export const TrashIcon = icon(<path d="M4 6h12M8 6V4h4v2M6 6l.7 10h6.6L14 6" />);
export const SearchIcon = icon(
  <>
    <circle cx="9" cy="9" r="5" />
    <path d="M13 13l3.5 3.5" />
  </>,
);
export const ChevronIcon = icon(<path d="M5 8l5 5 5-5" />);
export const PinIcon = icon(
  <>
    <path d="M10 17s5.5-4.6 5.5-9A5.5 5.5 0 0 0 4.5 8c0 4.4 5.5 9 5.5 9z" />
    <circle cx="10" cy="8" r="2" />
  </>,
);
export const WalletIcon = icon(
  <>
    <path d="M4 6.5A1.5 1.5 0 0 1 5.5 5H15v10H5.5A1.5 1.5 0 0 1 4 13.5v-7z" />
    <path d="M15 8.5h-2.5a1.5 1.5 0 0 0 0 3H15" />
  </>,
);
export const CheckIcon = icon(<path d="M4.5 10.5l3.5 3.5 7.5-8" />);
export const SuitcaseIcon = icon(
  <>
    <rect x="3.5" y="6.5" width="13" height="9" rx="1.8" />
    <path d="M7.5 6.5V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1.5" />
  </>,
);
export const ListIcon = icon(
  <path d="M7 5.5h9M7 10h9M7 14.5h9M4 5.5h.01M4 10h.01M4 14.5h.01" />,
);
export const MapIcon = icon(
  <>
    <path d="M3.5 5.5l4-1.5 5 1.5 4-1.5v10.5l-4 1.5-5-1.5-4 1.5V5.5z" />
    <path d="M7.5 4v10.5M12.5 5.5V16" />
  </>,
);
export const SparklesIcon = icon(
  <>
    <path d="M8.5 3.5 10 8l4.5 1.5L10 11l-1.5 4.5L7 11 2.5 9.5 7 8l1.5-4.5Z" />
    <path d="M15 3v3M13.5 4.5h3M15.5 13v3M14 14.5h3" />
  </>,
);
export const SunIcon = icon(
  <>
    <circle cx="10" cy="10" r="3.2" />
    <path d="M10 2.8v1.6M10 15.6v1.6M2.8 10h1.6M15.6 10h1.6M4.9 4.9l1.1 1.1M14 14l1.1 1.1M15.1 4.9 14 6M6 14l-1.1 1.1" />
  </>,
);
export const CloudIcon = icon(
  <path d="M6 15.5a3.3 3.3 0 0 1-.4-6.6 4.4 4.4 0 0 1 8.5 1A2.8 2.8 0 0 1 14 15.5H6Z" />,
);
export const RainIcon = icon(
  <>
    <path d="M6 12.2a3.3 3.3 0 0 1-.4-6.6 4.4 4.4 0 0 1 8.5 1A2.8 2.8 0 0 1 14 12.2H6Z" />
    <path d="M7 14.6l-.8 1.8M10.5 14.6l-.8 1.8M14 14.6l-.8 1.8" />
  </>,
);
export const SnowIcon = icon(
  <path d="M10 3v14M4 6.5l12 7M16 6.5l-12 7M8.2 4.2 10 5.8l1.8-1.6M8.2 15.8 10 14.2l1.8 1.6" />,
);
export const StormIcon = icon(
  <>
    <path d="M6 11.6a3.3 3.3 0 0 1-.4-6.6 4.4 4.4 0 0 1 8.5 1A2.8 2.8 0 0 1 14 11.6H6Z" />
    <path d="m10.4 11.8-2 2.6h2.6l-1.6 2.8" />
  </>,
);
export const ThumbUpIcon = icon(
  <>
    <path d="M6.5 9.5v7H4.2a.7.7 0 0 1-.7-.7V10.2a.7.7 0 0 1 .7-.7h2.3Z" />
    <path d="M6.5 9.5 9.2 4a1.6 1.6 0 0 1 2.9 1.2L11.6 8h3.7a1.3 1.3 0 0 1 1.3 1.6l-1.2 5.5a1.6 1.6 0 0 1-1.6 1.3H6.5" />
  </>,
);
export const ThumbDownIcon = icon(
  <>
    <path d="M6.5 10.5v-7H4.2a.7.7 0 0 0-.7.7v5.6a.7.7 0 0 0 .7.7h2.3Z" />
    <path d="M6.5 10.5 9.2 16a1.6 1.6 0 0 0 2.9-1.2L11.6 12h3.7a1.3 1.3 0 0 0 1.3-1.6l-1.2-5.5a1.6 1.6 0 0 0-1.6-1.3H6.5" />
  </>,
);
export const ShareIcon = icon(
  <>
    <circle cx="5.5" cy="10" r="1.8" />
    <circle cx="14.5" cy="5" r="1.8" />
    <circle cx="14.5" cy="15" r="1.8" />
    <path d="M7.1 9.1l5.8-3.2M7.1 10.9l5.8 3.2" />
  </>,
);
export const CalendarIcon = icon(
  <>
    <rect x="3.5" y="5" width="13" height="11.5" rx="1.8" />
    <path d="M3.5 8.5h13M7 3.5v3M13 3.5v3" />
  </>,
);
export const PrinterIcon = icon(
  <>
    <path d="M6 7.5V3.5h8v4M6 14H4.5v-5.5h11V14H14" />
    <rect x="6" y="11.5" width="8" height="5" rx="0.8" />
  </>,
);
