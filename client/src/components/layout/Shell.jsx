import { Outlet } from 'react-router-dom';
import { useCurrentUser, useLogout } from '../../hooks/useAuth.js';
import { Navbar } from './Navbar.jsx';
import { OfflineBanner } from './OfflineBanner.jsx';

export function Shell() {
  const user = useCurrentUser();
  const logout = useLogout();

  return (
    <div className="min-h-screen">
      <OfflineBanner />
      <Navbar user={user} onLogout={logout} />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
        <Outlet />
      </main>
    </div>
  );
}
