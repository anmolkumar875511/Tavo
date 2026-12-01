import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Card } from '../components/ui/Card.jsx';
import { WorkspaceSkeleton } from '../components/ui/Skeleton.jsx';
import { useJoinTrip } from '../hooks/useTrip.js';
import { getErrorMessage } from '../utils/errors.js';

export default function JoinTrip() {
  const { code } = useParams();
  const { mutate, error } = useJoinTrip();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    mutate(code.toUpperCase());
  }, [code, mutate]);

  if (error) {
    return (
      <Card className="flex flex-col items-center px-6 py-16 text-center">
        <p className="font-medium">We couldn’t join this trip</p>
        <p className="mt-1 text-sm text-muted">{getErrorMessage(error)}</p>
        <Link to="/" className="mt-6 text-sm font-medium text-accent hover:underline">
          Back to your trips
        </Link>
      </Card>
    );
  }

  return <WorkspaceSkeleton />;
}
