import { render, screen } from '@testing-library/react';
import { act, useEffect, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/lib/api/errors';
import { cortarSesion, restablecerCorte } from '@/lib/api/sessionCut';
import { tokenStore } from '@/lib/api/tokenStore';
import { parseSesion } from '@/lib/contracts';
import { createSessionWire } from '@/mocks/data';

const { refreshMock, loginMock, cerrarMock } = vi.hoisted(() => ({
  refreshMock: vi.fn(),
  loginMock: vi.fn(),
  cerrarMock: vi.fn(),
}));

vi.mock('@/lib/api/sesion', () => ({
  cerrarSesion: cerrarMock,
  iniciarSesion: loginMock,
  refrescarSesion: refreshMock,
}));

// El corte navega al login; aquí solo importa que la sesión y la caché se limpien.
vi.mock('@/app/router', () => ({
  router: { navigate: vi.fn(), state: { location: { href: '/' } } },
}));

import { SessionProvider, useSession } from '@/context/SessionContext';

let probe: ReturnType<typeof useSession> | null = null;

function SesionProbe() {
  const valor = useSession();
  useEffect(() => {
    probe = valor;
  });
  return <output>{valor.sesion?.sesionId ?? 'sin sesión'}</output>;
}

function montar(client = new QueryClient()) {
  const envoltura = ({ children }: { readonly children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <SessionProvider>{children}</SessionProvider>
    </QueryClientProvider>
  );
  render(<SesionProbe />, { wrapper: envoltura });
  return client;
}

/** Sesión sin refresco programado, para que el temporizador no intervenga. */
function sesionDe(cuenta: 'operador' | 'monitorista') {
  const sesion = parseSesion(createSessionWire(cuenta));
  delete sesion.refreshToken;
  return sesion;
}

describe('SessionProvider', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    restablecerCorte();
    refreshMock.mockReset();
    loginMock.mockReset();
    cerrarMock.mockReset();
    tokenStore.limpiar();
    localStorage.clear();
    probe = null;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** Sesión que vence en `vigenciaMs`; el refresco programado cae 60 s antes. */
  function sesionQueVence(vigenciaMs: number) {
    const sesion = {
      ...parseSesion(createSessionWire('operador')),
      expiraEn: Date.now() + vigenciaMs,
    };
    tokenStore.guardar(sesion);
    return sesion;
  }

  async function avanzar(ms: number) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  }

  it.each(['degradado', 'red'] as const)(
    'reintenta con espera creciente y conserva la sesión ante un fallo de refresco %s',
    async (kind) => {
      const sesion = sesionQueVence(5 * 60_000);
      refreshMock.mockRejectedValue(new ApiError(kind, 'indisponible'));

      montar();

      await avanzar(4 * 60_000 - 1);
      expect(refreshMock).not.toHaveBeenCalled();

      // Primer intento al llegar el margen; luego 2 s y 4 s.
      await avanzar(1);
      expect(refreshMock).toHaveBeenCalledTimes(1);
      expect(refreshMock).toHaveBeenCalledWith(sesion.refreshToken);
      await avanzar(1_999);
      expect(refreshMock).toHaveBeenCalledTimes(1);
      await avanzar(1);
      expect(refreshMock).toHaveBeenCalledTimes(2);
      await avanzar(4_000);
      expect(refreshMock).toHaveBeenCalledTimes(3);

      expect(screen.getByText(sesion.sesionId)).toBeInTheDocument();
      expect(probe!.renovacionFallida).toBe(true);
    },
  );

  it('si un reintento logra renovar, guarda la sesión nueva y quita el aviso', async () => {
    const sesion = sesionQueVence(2 * 60_000);
    const renovada = {
      ...sesion,
      sesionId: 'sesion-renovada',
      expiraEn: Date.now() + 60 * 60_000,
    };
    refreshMock
      .mockRejectedValueOnce(new ApiError('red', 'sin conexión'))
      .mockResolvedValueOnce(renovada);

    montar();

    await avanzar(60_000);
    expect(probe!.renovacionFallida).toBe(true);

    await avanzar(2_000);
    expect(refreshMock).toHaveBeenCalledTimes(2);
    expect(screen.getByText('sesion-renovada')).toBeInTheDocument();
    expect(probe!.renovacionFallida).toBe(false);
  });

  it('corta la sesión si el token expira sin haberse renovado', async () => {
    sesionQueVence(90_000);
    refreshMock.mockRejectedValue(new ApiError('degradado', 'indisponible'));

    montar();

    await avanzar(89_999);
    expect(screen.queryByText('sin sesión')).not.toBeInTheDocument();

    await avanzar(1);
    expect(screen.getByText('sin sesión')).toBeInTheDocument();
    expect(tokenStore.cargar()).toBeNull();
  });

  it('un 401 durante los reintentos cierra la sesión y quita el aviso', async () => {
    sesionQueVence(2 * 60_000);
    refreshMock
      .mockRejectedValueOnce(new ApiError('red', 'sin conexión'))
      .mockRejectedValueOnce(new ApiError('noAutorizado', 'sesión vencida'));

    montar();

    await avanzar(60_000);
    expect(probe!.renovacionFallida).toBe(true);

    await avanzar(2_000);
    expect(screen.getByText('sin sesión')).toBeInTheDocument();
    expect(probe!.renovacionFallida).toBe(false);
  });

  it('deja de reintentar al cerrar sesión', async () => {
    sesionQueVence(2 * 60_000);
    refreshMock.mockRejectedValue(new ApiError('red', 'sin conexión'));

    montar();

    await avanzar(60_000);
    expect(refreshMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      await probe!.logout();
    });
    await avanzar(60_000);
    expect(refreshMock).toHaveBeenCalledTimes(1);
  });

  it('cierra la sesión ante un fallo de refresco no autorizado', async () => {
    const sesion = { ...parseSesion(createSessionWire('operador')), expiraEn: Date.now() };
    tokenStore.guardar(sesion);
    refreshMock.mockRejectedValue(new ApiError('noAutorizado', 'sesión vencida'));

    montar();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(screen.getByText('sin sesión')).toBeInTheDocument();
    expect(tokenStore.cargar()).toBeNull();
  });

  it('el refresco programado comparte el refresco en vuelo (refreshCoordinator)', async () => {
    const sesion = { ...parseSesion(createSessionWire('operador')), expiraEn: Date.now() };
    tokenStore.guardar(sesion);
    let resolver: (valor: unknown) => void = () => {};
    refreshMock.mockReturnValue(new Promise((r) => (resolver = r)));
    const { refrescarSesionCoordinado } = await import('@/lib/api/refreshCoordinator');
    // Un 401 de client.ts llega primero y deja un refresco en vuelo.
    const enVuelo = refrescarSesionCoordinado(sesion.refreshToken!);

    montar();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(refreshMock).toHaveBeenCalledTimes(1);
    resolver(sesion);
    await act(async () => {
      await enVuelo;
    });
  });
});

describe('SessionProvider — caché de consultas al cambiar de sesión (A-1)', () => {
  beforeEach(() => {
    loginMock.mockReset();
    cerrarMock.mockReset();
    restablecerCorte();
    tokenStore.limpiar();
    localStorage.clear();
    probe = null;
  });

  it('vacía la caché al cerrar sesión', async () => {
    tokenStore.guardar(sesionDe('monitorista'));
    const client = montar();
    client.setQueryData(['mi-alcance'], { clientes_efectivos_ids: ['CLI-1'] });

    await act(async () => {
      await probe!.logout();
    });

    expect(client.getQueryData(['mi-alcance'])).toBeUndefined();
    expect(screen.getByText('sin sesión')).toBeInTheDocument();
  });

  it('vacía la caché en el corte de sesión', () => {
    tokenStore.guardar(sesionDe('monitorista'));
    const client = montar();
    client.setQueryData(['alcance', 'monitoristas'], ['SUJ-1']);

    act(() => {
      cortarSesion();
    });

    expect(client.getQueryData(['alcance', 'monitoristas'])).toBeUndefined();
    expect(screen.getByText('sin sesión')).toBeInTheDocument();
  });

  it('vacía la caché si inicia sesión otro sujeto y la conserva si es el mismo', async () => {
    tokenStore.guardar(sesionDe('monitorista'));
    const client = montar();
    client.setQueryData(['catalogos', 'vehiculos'], ['V-1']);

    loginMock.mockResolvedValueOnce(sesionDe('monitorista'));
    await act(async () => {
      await probe!.login({ usuario: 'monitorista@demo.ai27', contrasena: 'x' });
    });
    expect(client.getQueryData(['catalogos', 'vehiculos'])).toEqual(['V-1']);

    loginMock.mockResolvedValueOnce(sesionDe('operador'));
    await act(async () => {
      await probe!.login({ usuario: 'operador@demo.ai27', contrasena: 'x' });
    });
    expect(client.getQueryData(['catalogos', 'vehiculos'])).toBeUndefined();
  });
});
