import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';

export default function Dashboard() {
  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Your trips</h1>
        <Button disabled>New trip</Button>
      </div>
      <Card className="mt-8 flex flex-col items-center px-6 py-16 text-center">
        <p className="font-medium">No trips yet</p>
        <p className="mt-1 max-w-xs text-sm text-muted">
          Trip creation is coming soon. Your account is ready.
        </p>
      </Card>
    </>
  );
}
