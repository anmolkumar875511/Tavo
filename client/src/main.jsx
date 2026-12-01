import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { Toaster } from './components/ui/Toaster.jsx';
import { router } from './routes/index.jsx';
import { toast } from './store/toastStore.js';
import { getErrorMessage } from './utils/errors.js';
import './styles/index.css';

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false } },
  queryCache: new QueryCache({
    // A first load that fails is shown on the page. A refresh that fails keeps the old data on screen, so tell the user
    onError: (error, query) => {
      if (query.state.data !== undefined)
        toast.error(`Could not refresh. ${getErrorMessage(error)}`);
    },
  }),
  mutationCache: new MutationCache({
    // Forms show their own errors. Mutations flagged with meta.toast have no form, so they report here
    onError: (error, _variables, _context, mutation) => {
      if (mutation.meta?.toast) toast.error(getErrorMessage(error));
    },
  }),
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  </StrictMode>,
);
