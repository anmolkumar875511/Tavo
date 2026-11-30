import { Button } from '../ui/Button.jsx';
import { Modal } from '../ui/Modal.jsx';
import { getErrorMessage } from '../../utils/errors.js';

export function DeleteTripModal({ open, trip, onClose, onConfirm, loading, error }) {
  return (
    <Modal open={open} onClose={onClose} title="Delete this trip?">
      <p className="text-sm text-muted">
        “{trip.title}” and everything in it will be removed for all travelers. This cannot be
        undone.
      </p>
      {error && <p className="mt-3 text-sm text-danger">{getErrorMessage(error)}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Keep trip
        </Button>
        <Button className="bg-danger hover:bg-danger/90" loading={loading} onClick={onConfirm}>
          Delete trip
        </Button>
      </div>
    </Modal>
  );
}
