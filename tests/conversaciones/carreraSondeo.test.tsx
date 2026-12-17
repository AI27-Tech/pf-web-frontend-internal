import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useConversacion } from '@/features/conversaciones/useConversacion';
import { useTrabajoBandeja } from '@/features/conversaciones/useTrabajoBandeja';

const listar = vi.fn();
const listarMensajes = vi.fn();
const obtenerConversacion = vi.fn();

vi.mock('@/lib/api/conversaciones', () => ({
  listarTrabajoBandeja: (...args: unknown[]) => listar(...args),
  listarTrabajoBandejaSolicitudes: (...args: unknown[]) => listar(...args),
  listarMensajes: (...args: unknown[]) => listarMensajes(...args),
  obtenerConversacion: (...args: unknown[]) => obtenerConversacion(...args),
  registrarReciboLeido: () => Promise.resolve(),
  ErrorConversacionSoloLectura: class extends Error {},
  enviarMensaje: vi.fn(),
  reclamarConversacion: vi.fn(),
  liberarReclamo: vi.fn(),
  marcarAtendida: vi.fn(),
  transferirConversacion: vi.fn(),
}));
vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({ sesion: { accessToken: 'token-de-prueba', usuario: { id: 'otro' } } }),
}));
// Sin sondeo automático: el ciclo del sondeo se dispara a mano con `refetchQueries`.
vi.mock('@/lib/constants', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/constants')>()),
  CONVERSACIONES_POLLING_MS: false,
}));

/** Promesa que se resuelve desde fuera, para dejar el sondeo en vuelo. */
function diferida<T>() {
  let resolver!: (valor: T) => void;
  const promesa = new Promise<T>((r) => (resolver = r));
  return { promesa, resolver };
}

function montar() {
  const cliente = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={cliente}>{children}</QueryClientProvider>
  );
  return { cliente, wrapper };
}

const conv = (id: string) => ({ id }) as never;
const msg = (secuencia: number) => ({ secuencia }) as never;

describe('sondeo de conversaciones: una página cargada durante el ciclo se conserva', () => {
  beforeEach(() => {
    listar.mockReset();
    listarMensajes.mockReset();
    obtenerConversacion.mockReset();
  });

  it('useTrabajoBandeja conserva la página de `cargarMas`', async () => {
    const { cliente, wrapper } = montar();
    listar.mockResolvedValueOnce({ items: [conv('a')], revision: 1, cursor_siguiente: 'c-2' });
    const { result } = renderHook(() => useTrabajoBandeja('viaje'), { wrapper });
    await waitFor(() => expect(result.current.cargando).toBe(false));

    const delta = diferida<unknown>();
    listar.mockReturnValueOnce(delta.promesa); // ciclo del sondeo, en vuelo
    listar.mockResolvedValueOnce({ items: [conv('b')], revision: 1, cursor_siguiente: null });
    let sondeo!: Promise<void>;
    act(() => {
      sondeo = cliente.refetchQueries();
    });
    await act(async () => {
      await result.current.cargarMas();
    });
    await act(async () => {
      delta.resolver({ items: [conv('c')], revision: 2, cursor_siguiente: null });
      await sondeo;
    });

    await waitFor(() =>
      expect(result.current.items.map((c) => c.id).sort()).toEqual(['a', 'b', 'c']),
    );
  });

  it('useTrabajoBandeja conserva el delta del sondeo si `cargarMas` resuelve después', async () => {
    const { cliente, wrapper } = montar();
    listar.mockResolvedValueOnce({ items: [conv('a')], revision: 1, cursor_siguiente: 'c-2' });
    const { result } = renderHook(() => useTrabajoBandeja('viaje'), { wrapper });
    await waitFor(() => expect(result.current.cargando).toBe(false));
    const pagina = diferida<unknown>();
    listar.mockReturnValueOnce(pagina.promesa); // `cargarMas`, en vuelo
    listar.mockResolvedValueOnce({ items: [conv('c')], revision: 2, cursor_siguiente: 'c-2' });
    let carga!: Promise<void>;
    act(() => {
      carga = result.current.cargarMas();
    });
    await act(async () => {
      await cliente.refetchQueries(); // el sondeo termina primero
    });
    await act(async () => {
      pagina.resolver({ items: [conv('b')], revision: 1, cursor_siguiente: null });
      await carga;
    });
    expect(result.current.items.map((c) => c.id).sort()).toEqual(['a', 'b', 'c']);
    expect(result.current.revision).toBe(2);
  });

  it('useConversacion conserva la página de `cargarAnteriores`', async () => {
    const { cliente, wrapper } = montar();
    const detalle = { id: 'k', ultima_secuencia: 3 };
    obtenerConversacion.mockResolvedValue(detalle);
    listarMensajes.mockResolvedValueOnce({ items: [msg(2), msg(3)], hay_mas: true });
    const { result } = renderHook(() => useConversacion('k', { registrarRecibos: false }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.mensajes).toHaveLength(2));

    const delta = diferida<unknown>();
    listarMensajes.mockReturnValueOnce(delta.promesa); // ciclo del sondeo, en vuelo
    listarMensajes.mockResolvedValueOnce({ items: [msg(1)], hay_mas: false });
    let sondeo!: Promise<void>;
    act(() => {
      sondeo = cliente.refetchQueries();
    });
    await act(async () => {
      await result.current.cargarAnteriores();
    });
    await act(async () => {
      delta.resolver({ items: [msg(4)], hay_mas: false });
      await sondeo;
    });

    await waitFor(() =>
      expect(result.current.mensajes.map((m) => m.secuencia)).toEqual([1, 2, 3, 4]),
    );
    expect(result.current.hayMensajesAnteriores).toBe(false);
  });
});
