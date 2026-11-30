import { createBrowserRouter } from 'react-router-dom';
import { Shell } from '../components/layout/Shell.jsx';
import Dashboard from '../pages/Dashboard.jsx';
import JoinTrip from '../pages/JoinTrip.jsx';
import Login from '../pages/Login.jsx';
import Register from '../pages/Register.jsx';
import TripWorkspace from '../pages/TripWorkspace.jsx';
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
    children: [
      {
        element: <Shell />,
        children: [
          { path: '/', element: <Dashboard /> },
          { path: '/trips/:id', element: <TripWorkspace /> },
          { path: '/join/:code', element: <JoinTrip /> },
        ],
      },
    ],
  },
]);
