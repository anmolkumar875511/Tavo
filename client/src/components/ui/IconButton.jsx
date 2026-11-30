export function IconButton({ label, className = '', children, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`rounded-control p-1.5 text-muted transition-colors hover:bg-sunken hover:text-ink ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
