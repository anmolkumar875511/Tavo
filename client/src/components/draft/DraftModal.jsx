import { useState } from 'react';
import { useApplyDraft, useGenerateDraft } from '../../hooks/useDraft.js';
import { toast } from '../../store/toastStore.js';
import {
  buildApplyPayload,
  selectAll,
  summarize,
  toggleActivity,
  toggleStop,
} from '../../utils/draft.js';
import { Modal } from '../ui/Modal.jsx';
import { DraftForm } from './DraftForm.jsx';
import { DraftPreview } from './DraftPreview.jsx';

// "Plan it for me": describe the trip, review the AI's draft, add what you like
export function DraftModal({ open, onClose, trip, onApplied }) {
  const [draft, setDraft] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const generate = useGenerateDraft(trip.id);
  const apply = useApplyDraft(trip.id);

  // Proposals only make sense when someone else can vote
  const canPropose = trip.members.filter((m) => m.role !== 'viewer').length > 1;
  const [mode, setMode] = useState(canPropose ? 'proposals' : 'plan');

  const startOver = () => {
    setDraft(null);
    setSelected(new Set());
    generate.reset();
    apply.reset();
  };
  const handleClose = () => {
    startOver();
    onClose();
  };

  const create = (prompt) =>
    generate.mutate(prompt, {
      onSuccess: (result) => {
        setDraft(result);
        setSelected(selectAll(result));
      },
    });

  const add = () =>
    apply.mutate(buildApplyPayload(draft, selected, canPropose ? mode : 'plan'), {
      onSuccess: (result) => {
        toast.success(
          `Added ${result.destinations.length} ${result.destinations.length === 1 ? 'stop' : 'stops'}` +
            ` and ${result.activityCount} ${result.activityCount === 1 ? 'activity' : 'activities'}`,
        );
        onApplied(result.destinations[0]?.id);
        handleClose();
      },
    });

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={draft ? 'Review your draft' : 'Plan it for me'}
      size="lg"
    >
      {draft ? (
        <DraftPreview
          draft={draft}
          selected={selected}
          summary={summarize(draft, selected)}
          mode={mode}
          canPropose={canPropose}
          applying={apply.isPending}
          error={apply.error}
          onToggleStop={(key) => setSelected((s) => toggleStop(draft, s, key))}
          onToggleActivity={(key) => setSelected((s) => toggleActivity(s, key))}
          onModeChange={setMode}
          onBack={startOver}
          onApply={add}
        />
      ) : (
        <DraftForm
          trip={trip}
          loading={generate.isPending}
          error={generate.error}
          onSubmit={create}
        />
      )}
    </Modal>
  );
}
