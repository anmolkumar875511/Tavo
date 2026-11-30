import { Button } from '../ui/Button.jsx';
import { Input } from '../ui/Input.jsx';
import { getErrorMessage, getFieldErrors } from '../../utils/errors.js';

export function JoinTripForm({ onSubmit, loading, error, onCancel }) {
  const fields = getFieldErrors(error);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(new FormData(e.currentTarget).get('inviteCode'));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Input
        label="Invite code"
        name="inviteCode"
        placeholder="e.g. K7M2QX9A"
        autoComplete="off"
        maxLength={8}
        className="[&_input]:uppercase [&_input]:tracking-widest"
        error={fields.inviteCode ?? (error && getErrorMessage(error))}
        required
      />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={loading}>
          Join trip
        </Button>
      </div>
    </form>
  );
}
