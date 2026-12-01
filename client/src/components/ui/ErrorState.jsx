import { getErrorMessage } from '../../utils/errors.js';
import { Button } from './Button.jsx';
import { Card } from './Card.jsx';

// For a failed load. Offers a retry when the caller can refetch.
export function ErrorState({
  error,
  onRetry,
  title = 'Something went wrong',
  className = '',
}) {
  return (
    <Card
      role="alert"
      className={`flex flex-col items-center px-6 py-12 text-center ${className}`}
    >
      <p className="font-medium">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted">{getErrorMessage(error)}</p>
      {onRetry && (
        <Button variant="outline" className="mt-6" onClick={onRetry}>
          Try again
        </Button>
      )}
    </Card>
  );
}
