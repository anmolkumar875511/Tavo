import { Outlet } from 'react-router-dom';
import { useCurrentUser, useLogout } from '../../hooks/useAuth.js';
import { Navbar } from './Navbar.jsx';

export function Shell() {
  const user = useCurrentUser();
  const logout = useLogout();

  return (
    <div className="min-h-screen">
      <Navbar user={user} onLogout={logout} />
      <main className="mx-auto max-w-6xl px-6 py-10">
        <Outlet />
      </main>
    </div>
  );
}
