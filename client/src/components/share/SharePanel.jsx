import {
  useCalendarDownload,
  useDisableShare,
  useEnableShare,
} from '../../hooks/useShare.js';
import { useCopyToClipboard } from '../../hooks/useCopyToClipboard.js';
import { Button } from '../ui/Button.jsx';
import { CalendarIcon, PrinterIcon } from '../ui/Icons.jsx';

const shareLink = (token) => `${window.location.origin}/s/${token}`;

function Section({ title, hint, children }) {
  return (
    <section>
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-0.5 text-sm text-muted">{hint}</p>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function ExportSection({ trip }) {
  const download = useCalendarDownload({ tripId: trip.id, title: trip.title });
  return (
    <Section
      title="Take it with you"
      hint="Add the plan to your calendar, or save it as a PDF."
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          variant="outline"
          className="flex-1"
          loading={download.isPending}
          onClick={() => download.mutate()}
        >
          <CalendarIcon /> Add to calendar
        </Button>
        <a
          href={`/trips/${trip.id}/print`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-control border border-line bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-sunken"
        >
          <PrinterIcon /> Print or save as PDF
        </a>
      </div>
    </Section>
  );
}

function LinkSection({ trip }) {
  const enable = useEnableShare();
  const disable = useDisableShare();
  const { copied, copy } = useCopyToClipboard();
  const busy = enable.isPending || disable.isPending;
  const link = trip.shareToken ? shareLink(trip.shareToken) : null;

  return (
    <Section
      title="Public link"
      hint="Anyone with the link can view the plan. They cannot edit, and they never see expenses, budget, costs, notes or members."
    >
      {link ? (
        <div className="space-y-2">
          <input
            readOnly
            aria-label="Public link"
            value={link}
            onFocus={(e) => e.target.select()}
            className="h-10 w-full rounded-control border border-line bg-sunken px-3 text-base text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20 sm:text-sm"
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button className="flex-1" onClick={() => copy(link)}>
              {copied ? 'Link copied' : 'Copy link'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              title="The old link stops working"
              onClick={() => enable.mutate({ id: trip.id, regenerate: true })}
            >
              New link
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => disable.mutate(trip.id)}
            >
              Stop sharing
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="outline"
          className="w-full"
          loading={enable.isPending}
          onClick={() => enable.mutate({ id: trip.id })}
        >
          Create public link
        </Button>
      )}
    </Section>
  );
}

// Everyone gets export. Only the owner manages the public link
export function SharePanel({ trip }) {
  return (
    <div className="space-y-6">
      <ExportSection trip={trip} />
      {trip.myRole === 'owner' && (
        <>
          <hr className="border-line" />
          <LinkSection trip={trip} />
        </>
      )}
    </div>
  );
}
