import { Button } from '../ui/Button.jsx';
import { Input } from '../ui/Input.jsx';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { toDateInput } from '../../utils/format.js';

export function DestinationForm({ destination, trip, onSubmit, loading, error, onCancel }) {
  const fields = getFieldErrors(error);
  const min = toDateInput(trip.startDate);
  const max = toDateInput(trip.endDate);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({ ...Object.fromEntries(new FormData(e.currentTarget)), version: destination.version });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Input label="Name" name="name" defaultValue={destination.name} error={fields.name} required />
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Arrive"
          name="arrivalDate"
          type="date"
          min={min}
          max={max}
          defaultValue={toDateInput(destination.arrivalDate)}
          error={fields.arrivalDate}
          required
        />
        <Input
          label="Leave"
          name="departureDate"
          type="date"
          min={min}
          max={max}
          defaultValue={toDateInput(destination.departureDate)}
          error={fields.departureDate}
          required
        />
      </div>
      {error && !Object.keys(fields).length && (
        <p role="alert" className="text-sm text-danger">
          {getErrorMessage(error)}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={loading}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
