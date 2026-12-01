import { useId } from 'react';

const normalize = (option) =>
  typeof option === 'string' ? { value: option, label: option } : option;

export function Select({ label, options, className = '', ...props }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      <select
        id={id}
        className="h-10 w-full rounded-control border border-line bg-surface px-3 text-base text-ink sm:text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"
        {...props}
      >
        {options.map(normalize).map(({ value, label: text }) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
}
