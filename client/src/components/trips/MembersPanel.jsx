import { useState } from 'react';
import { useRemoveMember, useUpdateMemberRole } from '../../hooks/useTrip.js';
import { toast } from '../../store/toastStore.js';
import { getErrorMessage } from '../../utils/errors.js';
import { ConfirmModal } from '../ui/ConfirmModal.jsx';
import { InviteCard } from './InviteCard.jsx';
import { MemberList } from './MemberList.jsx';

// The Members tab. Only the owner gets the role controls
export function MembersPanel({ trip }) {
  const [removing, setRemoving] = useState(null);
  const changeRole = useUpdateMemberRole();
  const remove = useRemoveMember();
  const isOwner = trip.myRole === 'owner';

  const manage = isOwner && {
    busyId: changeRole.isPending ? changeRole.variables?.userId : null,
    onRoleChange: (member, role) =>
      changeRole.mutate(
        { tripId: trip.id, userId: member.userId, role },
        { onError: (error) => toast.error(getErrorMessage(error)) },
      ),
    onRemove: (member) => {
      remove.reset();
      setRemoving(member);
    },
  };

  const close = () => setRemoving(null);

  return (
    <div className="mt-6 grid max-w-3xl gap-6 md:grid-cols-[minmax(0,1fr)_18rem]">
      <MemberList members={trip.members} manage={manage} />
      {trip.inviteCode && <InviteCard code={trip.inviteCode} />}

      <ConfirmModal
        open={Boolean(removing)}
        title="Remove from trip?"
        message={`${removing?.name ?? 'This person'} will lose access to this trip. They can join again with the invite code.`}
        confirmLabel="Remove"
        loading={remove.isPending}
        error={remove.error}
        onClose={close}
        onConfirm={() =>
          remove.mutate(
            { tripId: trip.id, userId: removing.userId },
            { onSuccess: close },
          )
        }
      />
    </div>
  );
}
