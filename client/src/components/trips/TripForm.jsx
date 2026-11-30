import { Button } from '../ui/Button.jsx';
import { Input } from '../ui/Input.jsx';
import { Select } from '../ui/Select.jsx';
import { CURRENCIES } from '../../utils/constants.js';
import { toDateInput } from '../../utils/format.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';

export function TripForm({ trip, onSubmit, loading, error, submitLabel, onCancel }) {
  const fields = getFieldErrors(error);

  const handleSubmit = (e) => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    onSubmit({ ...form, budget: Number(form.budget || 0) });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Input
        label="Trip name"
        name="title"
        placeholder="Goa with friends"
        defaultValue={trip?.title}
        error={fields.title}
        required
      />
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Starts"
          name="startDate"
          type="date"
          defaultValue={trip && toDateInput(trip.startDate)}
          error={fields.startDate}
          required
        />
        <Input
          label="Ends"
          name="endDate"
          type="date"
          defaultValue={trip && toDateInput(trip.endDate)}
          error={fields.endDate}
          required
        />
      </div>
      <div className="grid grid-cols-[1fr_7rem] gap-4">
        <Input
          label="Budget"
          name="budget"
          type="number"
          min="0"
          step="any"
          placeholder="0"
          defaultValue={trip?.budget}
          error={fields.budget}
        />
        <Select
          label="Currency"
          name="currency"
          options={CURRENCIES}
          defaultValue={trip?.currency ?? 'INR'}
        />
      </div>
      {error && !Object.keys(fields).length && (
        <p role="alert" className="text-sm text-danger">
          {getErrorMessage(error)}
        </p>
      )}
      <div className="flex justify-end gap-2 pt-2">
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={loading}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
