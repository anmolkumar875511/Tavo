import { Link } from 'react-router-dom';
import { Button } from '../ui/Button.jsx';
import { Logo } from './Logo.jsx';

export function Navbar({ user, onLogout }) {
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
        <Link to="/" aria-label="Go to your trips">
          <Logo className="text-xl" />
        </Link>
        <div className="flex items-center gap-3">
          {user && <span className="hidden text-sm text-muted sm:block">{user.name}</span>}
          <Button variant="ghost" size="sm" onClick={onLogout}>
            Log out
          </Button>
        </div>
      </div>
    </header>
  );
}
