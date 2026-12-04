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

  it.each(['degradado', 'red'] as const)(
    'conserva la sesión ante un fallo de refresco %s',
    async (kind) => {
      const sesion = { ...parseSesion(createSessionWire('operador')), expiraEn: Date.now() };
      tokenStore.guardar(sesion);
      refreshMock.mockRejectedValue(new ApiError(kind, 'indisponible'));

      montar();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });

      expect(screen.getByText(sesion.sesionId)).toBeInTheDocument();
      expect(refreshMock).toHaveBeenCalledWith(sesion.refreshToken);
    },
  );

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
