import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { AuthProvider } from '../features/auth/context/AuthProvider';
import { LiveUpdatesProvider } from '../features/live/LiveUpdatesProvider';
import { LocationProvider } from '../shared/location/LocationProvider';
import { ToastProvider } from '../shared/ui/Toast';

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1 } } }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <LiveUpdatesProvider>
            <LocationProvider>{children}</LocationProvider>
          </LiveUpdatesProvider>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
