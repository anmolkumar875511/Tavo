export function IconButton({ label, className = '', children, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`rounded-control p-2 text-muted sm:p-1.5 transition-colors hover:bg-sunken hover:text-ink ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
