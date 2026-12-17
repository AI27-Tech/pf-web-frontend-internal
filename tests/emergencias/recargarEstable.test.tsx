import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import type { ReactNode } from 'react';
import { useEmergenciasViaje } from '@/features/emergencias/activacion/useEmergenciasViaje';
import { API_PREFIX } from '@/lib/constants';

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({ sesion: { accessToken: 'token-de-prueba' } }),
}));

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function envoltorio() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 0 } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={cliente}>{children}</QueryClientProvider>
  );
}

describe('useEmergenciasViaje: recargar estable', () => {
  it('mantiene la misma identidad de `recargar` entre lecturas', async () => {
    server.use(
      http.get(`${API_PREFIX}/panel/viajes/v-1/emergencias`, () =>
        HttpResponse.json({ items: [] }),
      ),
    );
    const { result } = renderHook(() => useEmergenciasViaje('v-1'), { wrapper: envoltorio() });
    const inicial = result.current.recargar;
    await waitFor(() => expect(result.current.cargando).toBe(false));
    expect(result.current.recargar).toBe(inicial);
    await result.current.recargar();
    expect(result.current.recargar).toBe(inicial);
  });
});
