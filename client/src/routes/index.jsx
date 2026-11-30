import { createBrowserRouter } from 'react-router-dom';
import { Shell } from '../components/layout/Shell.jsx';
import Dashboard from '../pages/Dashboard.jsx';
import Login from '../pages/Login.jsx';
import Register from '../pages/Register.jsx';
import { GuestRoute, ProtectedRoute } from './guards.jsx';

export const router = createBrowserRouter([
  {
    element: <GuestRoute />,
    children: [
      { path: '/login', element: <Login /> },
      { path: '/register', element: <Register /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [{ element: <Shell />, children: [{ path: '/', element: <Dashboard /> }] }],
  },
]);
