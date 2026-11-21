import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { LocationProvider } from '../shared/location/LocationProvider';
import { ToastProvider } from '../shared/ui/Toast';

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1 } } }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <LocationProvider>{children}</LocationProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
