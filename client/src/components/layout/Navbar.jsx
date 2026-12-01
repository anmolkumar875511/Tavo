import { Link } from 'react-router-dom';
import { Button } from '../ui/Button.jsx';
import { Logo } from './Logo.jsx';

export function Navbar({ user, onLogout }) {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" aria-label="Go to your trips">
          <Logo className="text-xl" />
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          {user && (
            <>
              <span className="hidden text-sm text-muted sm:block">{user.name}</span>
              <span
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent-strong sm:hidden"
              >
                {user.name.charAt(0).toUpperCase()}
              </span>
            </>
          )}
          <Button variant="ghost" size="sm" onClick={onLogout}>
            Log out
          </Button>
        </div>
      </div>
    </header>
  );
}
