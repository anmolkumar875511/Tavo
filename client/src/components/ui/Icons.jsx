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
