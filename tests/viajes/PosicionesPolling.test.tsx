import type { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { usePosicionesViaje } from '@/features/viajes/posiciones/usePosicionesViaje';
import { POSICIONES_POLLING_MS } from '@/lib/constants';

const api = vi.hoisted(() => ({
  listarPosicionesViaje: vi.fn(),
  obtenerAsignacion: vi.fn(),
}));

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({ sesion: { accessToken: 'token-de-prueba' } }),
}));

vi.mock('@/lib/api/posiciones', () => ({
  listarPosicionesViaje: api.listarPosicionesViaje,
}));

vi.mock('@/lib/api/viajeDetalle', () => ({
  obtenerAsignacion: api.obtenerAsignacion,
}));

function crearWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  };
}

function crearQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
  });
}

async function avanzar(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  api.listarPosicionesViaje.mockReset().mockResolvedValue({ viaje_id: 'VJ-1', posiciones: [] });
  api.obtenerAsignacion.mockReset().mockResolvedValue({ unidades: [] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('usePosicionesViaje', () => {
  it('lee al inicio, repite mientras el viaje está en curso y se detiene al desmontar', async () => {
    const queryClient = crearQueryClient();
    const { unmount } = renderHook(
      ({ enCurso }: { enCurso: boolean }) =>
        usePosicionesViaje('VJ-1', { habilitado: true, enCurso }),
      { initialProps: { enCurso: true }, wrapper: crearWrapper(queryClient) },
    );

    await avanzar(0);
    expect(api.listarPosicionesViaje).toHaveBeenCalledTimes(1);

    await avanzar(POSICIONES_POLLING_MS);
    expect(api.listarPosicionesViaje).toHaveBeenCalledTimes(2);

    await avanzar(POSICIONES_POLLING_MS);
    expect(api.listarPosicionesViaje).toHaveBeenCalledTimes(3);

    unmount();
    await avanzar(POSICIONES_POLLING_MS * 2);
    expect(api.listarPosicionesViaje).toHaveBeenCalledTimes(3);
  });

  it('deja de sondear cuando el viaje sale de los estados en curso', async () => {
    const queryClient = crearQueryClient();
    const { rerender } = renderHook(
      ({ enCurso }: { enCurso: boolean }) =>
        usePosicionesViaje('VJ-1', { habilitado: true, enCurso }),
      { initialProps: { enCurso: true }, wrapper: crearWrapper(queryClient) },
    );

    await avanzar(0);
    await avanzar(POSICIONES_POLLING_MS);
    expect(api.listarPosicionesViaje).toHaveBeenCalledTimes(2);

    rerender({ enCurso: false });
    await avanzar(POSICIONES_POLLING_MS * 2);

    expect(api.listarPosicionesViaje).toHaveBeenCalledTimes(2);
  });

  it('pausa el intervalo con la pestaña oculta y lo reanuda al volver', async () => {
    const visibilidad = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    try {
      const queryClient = crearQueryClient();
      renderHook(() => usePosicionesViaje('VJ-1', { habilitado: true, enCurso: true }), {
        wrapper: crearWrapper(queryClient),
      });

      await avanzar(0);
      await avanzar(POSICIONES_POLLING_MS);
      expect(api.listarPosicionesViaje).toHaveBeenCalledTimes(2);

      visibilidad.mockReturnValue('hidden');
      document.dispatchEvent(new Event('visibilitychange'));
      await avanzar(POSICIONES_POLLING_MS);
      expect(api.listarPosicionesViaje).toHaveBeenCalledTimes(2);

      visibilidad.mockReturnValue('visible');
      document.dispatchEvent(new Event('visibilitychange'));
      await avanzar(POSICIONES_POLLING_MS);
      expect(api.listarPosicionesViaje).toHaveBeenCalledTimes(3);
    } finally {
      visibilidad.mockRestore();
    }
  });
});
