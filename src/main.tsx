import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { paths } from './app/paths';
import { routes } from './app/routes';
import { createQueryClient } from './app/queryClient';
import { endSession, getAccessToken, markSessionExpired } from './features/auth/session';
import { configureClientAuth } from './shared/api/client';
import './styles/global.css';
const router = createBrowserRouter(routes);
const client = createQueryClient();
configureClientAuth({
  getAccessToken,
  onUnauthorized: () => {
    endSession();
    markSessionExpired();
    client.clear();
    if (router.state.location.pathname !== paths.login) {
      void router.navigate(paths.login, { replace: true, state: { sessionExpired: true } });
    }
  },
});
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
