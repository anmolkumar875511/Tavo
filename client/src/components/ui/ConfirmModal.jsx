import { Button } from './Button.jsx';
import { Modal } from './Modal.jsx';
import { getErrorMessage } from '../../utils/errors.js';

export function ConfirmModal({ open, title, message, confirmLabel, onClose, onConfirm, loading, error }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm text-muted">{message}</p>
      {error && <p className="mt-3 text-sm text-danger">{getErrorMessage(error)}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button className="bg-danger hover:bg-danger/90" loading={loading} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
