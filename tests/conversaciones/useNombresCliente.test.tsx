import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/errors';

const { listarMock, entorno } = vi.hoisted(() => ({
  listarMock: vi.fn(),
  entorno: { sesion: null as unknown },
}));

vi.mock('@/lib/api/clientes', () => ({ listarTodosClientes: listarMock }));
vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({ sesion: entorno.sesion }),
}));

import { useNombresCliente } from '@/features/conversaciones/useNombresCliente';

function sesionDe(id: string, accessToken: string) {
  return { accessToken, usuario: { id } };
}

describe('useNombresCliente', () => {
  beforeEach(() => {
    listarMock.mockReset();
    entorno.sesion = sesionDe('usr-1', 'token-1');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('carga los nombres por id', async () => {
    listarMock.mockResolvedValue([{ id: 'CLI-1', nombre: 'Transportes Uno' }]);

    const { result } = renderHook(() => useNombresCliente());

    await waitFor(() => expect(result.current).toEqual({ 'CLI-1': 'Transportes Uno' }));
  });

  it('no vuelve a descargar el catálogo cuando se renueva el token', async () => {
    listarMock.mockResolvedValue([]);

    const { rerender } = renderHook(() => useNombresCliente());
    await waitFor(() => expect(listarMock).toHaveBeenCalledTimes(1));

    // Renovación: mismo sujeto, otro accessToken y otro objeto de sesión.
    entorno.sesion = sesionDe('usr-1', 'token-2');
    rerender();

    expect(listarMock).toHaveBeenCalledTimes(1);
  });

  it('lo vuelve a pedir si entra otro sujeto, con el token vigente', async () => {
    listarMock.mockResolvedValue([]);

    const { rerender } = renderHook(() => useNombresCliente());
    await waitFor(() => expect(listarMock).toHaveBeenCalledTimes(1));

    entorno.sesion = sesionDe('usr-2', 'token-9');
    rerender();

    await waitFor(() => expect(listarMock).toHaveBeenCalledTimes(2));
    expect(listarMock.mock.calls[1]?.[0]).toBe('token-9');
  });

  it('cancela la petición al desmontar', async () => {
    let senal: AbortSignal | undefined;
    listarMock.mockImplementation((_token: string, signal: AbortSignal) => {
      senal = signal;
      return new Promise(() => {});
    });

    const { unmount } = renderHook(() => useNombresCliente());
    await waitFor(() => expect(senal).toBeDefined());
    expect(senal?.aborted).toBe(false);

    unmount();

    expect(senal?.aborted).toBe(true);
  });

  it('no pide el catálogo si el rol no puede listarlo', () => {
    renderHook(() => useNombresCliente(false));

    expect(listarMock).not.toHaveBeenCalled();
  });

  it('registra un fallo del catálogo en vez de descartarlo', async () => {
    const consola = vi.spyOn(console, 'error').mockImplementation(() => {});
    const fallo = new ApiError('degradado', 'indisponible');
    listarMock.mockRejectedValue(fallo);

    renderHook(() => useNombresCliente());

    await waitFor(() => expect(consola).toHaveBeenCalledTimes(1));
    expect(consola.mock.calls[0]?.[1]).toBe(fallo);
  });

  it('no registra un 401: la sesión la resuelve el flujo de sesión', async () => {
    const consola = vi.spyOn(console, 'error').mockImplementation(() => {});
    listarMock.mockRejectedValue(new ApiError('noAutorizado', 'sesión vencida'));

    renderHook(() => useNombresCliente());

    await waitFor(() => expect(listarMock).toHaveBeenCalledTimes(1));
    await Promise.resolve();
    expect(consola).not.toHaveBeenCalled();
  });
});
