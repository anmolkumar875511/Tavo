import { myVoteOf, proposerName, votersLabel } from '../../utils/votes.js';
import { Badge } from '../ui/Badge.jsx';
import { Button } from '../ui/Button.jsx';
import { ThumbDownIcon, ThumbUpIcon } from '../ui/Icons.jsx';

const STYLES = {
  1: 'border-ok bg-ok/10 text-ok',
  [-1]: 'border-danger bg-danger/10 text-danger',
};

function VoteButton({ value, count, label, names, active, disabled, onClick, children }) {
  const className = `inline-flex h-8 items-center gap-1.5 rounded-control border px-2.5 text-xs font-medium transition-colors ${
    active ? STYLES[value] : 'border-line text-muted'
  }`;
  // Viewers see the count, but get no button
  if (disabled && !onClick) {
    return (
      <span className={className} title={names}>
        {children} {count}
      </span>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={`${label}, ${count} so far`}
      title={names}
      disabled={disabled}
      onClick={onClick}
      className={`${className} ${active ? '' : 'hover:bg-sunken hover:text-ink'} disabled:opacity-60`}
    >
      {children} {count}
    </button>
  );
}

// Shows how a proposal is doing, and lets members vote. UI only: the page decides what a click does
export function VoteBar({ activity, voting }) {
  const { tally } = activity;
  const mine = myVoteOf(activity, voting.myId);
  const busy = voting.pendingId === activity.id;
  const moreNeeded = Math.max(0, tally.needed - tally.yes);
  const cast = (value) => voting.onVote(activity.id, mine === value ? 0 : value); // press again to take back

  return (
    <div className="mt-2.5 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <VoteButton
          value={1}
          label="Vote yes"
          count={tally.yes}
          names={`Yes: ${votersLabel(activity, voting.members, 1)}`}
          active={mine === 1}
          disabled={!voting.canVote || busy}
          onClick={voting.canVote ? () => cast(1) : undefined}
        >
          <ThumbUpIcon className="h-3.5 w-3.5" />
        </VoteButton>
        <VoteButton
          value={-1}
          label="Vote no"
          count={tally.no}
          names={`No: ${votersLabel(activity, voting.members, -1)}`}
          active={mine === -1}
          disabled={!voting.canVote || busy}
          onClick={voting.canVote ? () => cast(-1) : undefined}
        >
          <ThumbDownIcon className="h-3.5 w-3.5" />
        </VoteButton>

        {tally.passing ? (
          <Badge tone="ok">Passing</Badge>
        ) : (
          <span className="text-xs text-muted">
            {moreNeeded} more {moreNeeded === 1 ? 'yes' : 'yes votes'} needed
          </span>
        )}

        {activity.canApprove && (
          <Button
            size="sm"
            className="ml-auto"
            loading={busy && voting.approving}
            disabled={busy}
            onClick={() => voting.onApprove(activity.id)}
          >
            Add to plan
          </Button>
        )}
      </div>
      {proposerName(activity, voting.members) && (
        <p className="text-xs text-muted">
          Proposed by {proposerName(activity, voting.members)}
        </p>
      )}
    </div>
  );
}
