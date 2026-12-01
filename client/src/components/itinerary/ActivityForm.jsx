import { Button } from '../ui/Button.jsx';
import { Input } from '../ui/Input.jsx';
import { Select } from '../ui/Select.jsx';
import { Textarea } from '../ui/Textarea.jsx';
import { ACTIVITY_CATEGORIES } from '../../utils/constants.js';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';
import { toDateInput } from '../../utils/format.js';
import { dayKey, timeInput, toUtcIso } from '../../utils/itinerary.js';

export function ActivityForm({ activity, day, trip, onSubmit, loading, error, onCancel }) {
  const fields = getFieldErrors(error);

  const handleSubmit = (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    onSubmit({
      title: f.title,
      category: f.category,
      start: toUtcIso(f.date, f.startTime),
      end: f.endTime ? toUtcIso(f.date, f.endTime) : null,
      cost: Number(f.cost || 0),
      notes: f.notes ?? '',
      version: activity?.version,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Input
        label="What are you doing?"
        name="title"
        placeholder="Amber Fort sunrise"
        defaultValue={activity?.title}
        error={fields.title}
        autoFocus
        required
      />
      <div className="grid grid-cols-2 gap-4">
        <Select
          label="Category"
          name="category"
          options={ACTIVITY_CATEGORIES}
          defaultValue={activity?.category ?? 'sightseeing'}
        />
        <Input
          label={`Cost (${trip.currency})`}
          name="cost"
          type="number"
          min="0"
          step="any"
          placeholder="0"
          defaultValue={activity?.cost || ''}
          error={fields.cost}
        />
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Input
          label="Date"
          className="col-span-2 sm:col-span-1"
          name="date"
          type="date"
          min={toDateInput(trip.startDate)}
          max={toDateInput(trip.endDate)}
          defaultValue={activity ? dayKey(activity.start) : day}
          error={fields.start}
          required
        />
        <Input
          label="Starts"
          name="startTime"
          type="time"
          defaultValue={activity ? timeInput(activity.start) : '09:00'}
          required
        />
        <Input
          label="Ends"
          name="endTime"
          type="time"
          defaultValue={activity?.end ? timeInput(activity.end) : ''}
          error={fields.end}
        />
      </div>
      <Textarea
        label="Notes"
        name="notes"
        placeholder="Booking details, things to carry…"
        defaultValue={activity?.notes}
        error={fields.notes}
      />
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
          {activity ? 'Save changes' : 'Add activity'}
        </Button>
      </div>
    </form>
  );
}
