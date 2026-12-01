import { useState } from 'react';
import { Button } from '../ui/Button.jsx';
import { toast } from '../../store/toastStore.js';
import { Card } from '../ui/Card.jsx';

export function InviteCard({ code }) {
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/join/${code}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Could not copy. Select the code and share it by hand');
    }
  };

  return (
    <Card className="p-5">
      <h2 className="font-semibold">Invite travelers</h2>
      <p className="mt-1 text-sm text-muted">Anyone with this link joins as an editor.</p>
      <p className="mt-4 rounded-control bg-sunken px-3 py-2 text-center text-lg font-semibold tracking-[0.25em]">
        {code}
      </p>
      <Button variant="outline" className="mt-3 w-full" onClick={copy}>
        {copied ? 'Link copied' : 'Copy invite link'}
      </Button>
    </Card>
  );
}
