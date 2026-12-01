import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom';
import { Logo } from './Logo.jsx';

// Shown when a page crashes while rendering, or when no route matches
export function RouteError() {
  const error = useRouteError();
  const missing = isRouteErrorResponse(error) && error.status === 404;

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <Logo className="text-2xl" />
      <h1 className="mt-10 text-2xl font-semibold tracking-tight">
        {missing ? 'This page does not exist' : 'Something broke on our side'}
      </h1>
      <p className="mt-2 max-w-sm text-sm text-muted">
        {missing
          ? 'The link may be old or mistyped.'
          : 'Reload the page to try again. If it keeps happening, your trip data is safe.'}
      </p>
      <div className="mt-8 flex gap-3">
        <Link
          to="/"
          className="inline-flex h-10 items-center rounded-control bg-accent px-4 text-sm font-medium text-white hover:bg-accent-strong"
        >
          Go to your trips
        </Link>
        {!missing && (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex h-10 items-center rounded-control border border-line bg-surface px-4 text-sm font-medium hover:bg-sunken"
          >
            Reload
          </button>
        )}
      </div>
    </main>
  );
}
