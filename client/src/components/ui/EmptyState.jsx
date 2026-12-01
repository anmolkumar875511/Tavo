import { Card } from './Card.jsx';

export function EmptyState({ icon, title, children, action, className = '' }) {
  return (
    <Card className={`flex flex-col items-center px-6 py-12 text-center ${className}`}>
      {icon && (
        <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent">
          {icon}
        </span>
      )}
      <p className="font-medium">{title}</p>
      {children && <p className="mt-1 max-w-xs text-sm text-muted">{children}</p>}
      {action && <div className="mt-6 flex flex-wrap justify-center gap-2">{action}</div>}
    </Card>
  );
}
