import { useEffect, useState } from 'react';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { formatCurrency, formatDateRange } from '../../utils/format.js';
import { Button } from '../ui/Button.jsx';
import { SparklesIcon } from '../ui/Icons.jsx';
import { Textarea } from '../ui/Textarea.jsx';

const EXAMPLES = [
  'Forts, palaces and local food',
  'Relaxed, with markets and cafes',
  'Budget adventure with lots of walking',
];
const STEPS = [
  'Planning your route…',
  'Finding the places on the map…',
  'Writing each day…',
  'Almost there…',
];
const MIN_LENGTH = 10;

function Working() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setInterval(
      () => setStep((s) => Math.min(s + 1, STEPS.length - 1)),
      6000,
    );
    return () => clearInterval(timer);
  }, []);
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-12 text-center">
      <span className="h-6 w-6 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      <p className="text-sm font-medium">{STEPS[step]}</p>
      <p className="text-xs text-muted">This can take up to a minute.</p>
    </div>
  );
}

// Step 1: say what you want. UI only: the page decides what happens on submit
export function DraftForm({ trip, loading, error, onSubmit }) {
  const [prompt, setPrompt] = useState('');
  if (loading) return <Working />;

  const ready = prompt.trim().length >= MIN_LENGTH;
  const fieldError = getFieldErrors(error).prompt;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) onSubmit(prompt.trim());
      }}
      className="space-y-4"
    >
      <Textarea
        label="What kind of trip do you want?"
        rows={4}
        maxLength={500}
        autoFocus
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="For example: 5 days in Rajasthan with forts and good food"
        error={fieldError}
      />
      <div className="flex flex-wrap gap-2">
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => setPrompt(example)}
            className="rounded-full border border-line px-3 py-1 text-xs text-muted transition-colors hover:bg-sunken hover:text-ink"
          >
            {example}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted">
        Uses your trip dates ({formatDateRange(trip.startDate, trip.endDate)})
        {trip.budget > 0 && ` and budget (${formatCurrency(trip.budget, trip.currency)})`}
        . Stops already in your plan are kept, and the draft fills the days after them.
        Nothing is added until you review it.
      </p>
      {error && !fieldError && (
        <p className="text-sm text-danger">{getErrorMessage(error)}</p>
      )}
      <Button type="submit" className="w-full" disabled={!ready}>
        <SparklesIcon /> Create draft
      </Button>
    </form>
  );
}
