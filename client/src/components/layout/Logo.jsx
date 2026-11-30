export function Logo({ className = '' }) {
  return (
    <span
      className={`inline-flex items-baseline font-semibold tracking-tight text-ink ${className}`}
      aria-label="tavo"
    >
      ta
      <svg
        viewBox="0 0 20 16"
        className="mx-[0.04em] h-[0.62em] w-[0.78em] self-baseline"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M2 2l8 12 8-12"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="2" r="2.4" className="fill-accent" />
      </svg>
      o
    </span>
  );
}
