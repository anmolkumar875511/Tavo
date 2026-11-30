export function Card({ className = '', children, ...props }) {
  return (
    <div
      className={`rounded-card border border-line bg-surface shadow-soft ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
