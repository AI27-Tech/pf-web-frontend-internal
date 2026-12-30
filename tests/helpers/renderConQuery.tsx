/*
 * render de Testing Library con un QueryClientProvider propio por montaje (sin reintentos
 * y sin staleTime), para pantallas cuyos hooks leen datos con React Query.
 */
import type { ReactElement, ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render as renderRtl, type RenderOptions } from '@testing-library/react';

export function render(ui: ReactElement, opciones: Omit<RenderOptions, 'wrapper'> = {}) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 0 } } });
  const Envoltorio = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={cliente}>{children}</QueryClientProvider>
  );
  return renderRtl(ui, { ...opciones, wrapper: Envoltorio });
}
