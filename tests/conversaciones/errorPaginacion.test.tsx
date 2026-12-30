import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useTrabajoBandeja } from '@/features/conversaciones/useTrabajoBandeja';

const listar = vi.fn();

vi.mock('@/lib/api/conversaciones', () => ({
  listarTrabajoBandeja: (...args: unknown[]) => listar(...args),
  listarTrabajoBandejaSolicitudes: (...args: unknown[]) => listar(...args),
}));
vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({ sesion: { accessToken: 'token-de-prueba' } }),
}));
// Sin sondeo automático: la lectura posterior se dispara a mano, como lo haría un ciclo del sondeo.
vi.mock('@/lib/constants', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/constants')>()),
  CONVERSACIONES_POLLING_MS: false,
}));

const pagina = { items: [], revision: 1, cursor_siguiente: 'c-2' };

describe('useTrabajoBandeja: error de paginación', () => {
  beforeEach(() => listar.mockReset());

  it('se descarta cuando llega una lectura exitosa posterior', async () => {
    const cliente = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 0 } },
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={cliente}>{children}</QueryClientProvider>
    );
    listar.mockResolvedValueOnce(pagina); // primera lectura
    listar.mockRejectedValueOnce(new Error('falló la página')); // cargarMas
    const { result } = renderHook(() => useTrabajoBandeja('viaje'), { wrapper });
    await waitFor(() => expect(result.current.cargando).toBe(false));

    await act(async () => {
      await result.current.cargarMas();
    });
    expect(result.current.error?.message).toBe('falló la página');

    // Un ciclo de sondeo posterior tiene éxito: el error de paginación ya no aplica.
    await new Promise((r) => setTimeout(r, 5));
    listar.mockResolvedValueOnce({ ...pagina, revision: 2 });
    await act(async () => {
      await cliente.refetchQueries();
    });
    await waitFor(() => expect(result.current.error).toBeNull());
  });
});
