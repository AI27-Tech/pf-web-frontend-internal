/*
 * Providers raíz de la app. Envuelve al router con los contextos contados.
 * Hoy SessionProvider y QueryClientProvider; el resto (degradación, modal, etc.) se añadirá aquí.
 */

import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SessionProvider } from '@/context/SessionContext';
import { CONSULTA_STALE_TIME_MS } from '@/lib/constants';
import '@ai27-tech/ui/styles.css';

/** Cliente de Query con configuración V1: sin reintentos automáticos, sin refetch en focus. */
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      staleTime: CONSULTA_STALE_TIME_MS,
      refetchOnWindowFocus: false,
    },
  },
});

// SessionProvider va dentro de QueryClientProvider: vacía esta caché al cambiar de sesión.
export function AppProviders({ children }: { readonly children: ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>{children}</SessionProvider>
    </QueryClientProvider>
  );
}
