/*
 * Soporte de las pruebas de propiedades del enlace de Motive (E2-T12): servidor MSW con los
 * handlers del mock, sesión simulada con rol ajustable y un render con QueryClient limpio.
 */
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { setupServer } from 'msw/node';
import type { ReactElement, ReactNode } from 'react';
import { vi } from 'vitest';
import { Rol } from '@ai27-tech/contracts/roles';
import { API_PREFIX } from '@/lib/constants';
import { mockAccessToken } from '@/mocks/data';
import { handlersEnlacesMotive, reiniciarEnlacesMotiveMock } from '@/mocks/enlacesMotive';
import { handlersRoster, reiniciarRosterMock } from '@/mocks/roster';

export const ruta = (segmento: string) => `*${API_PREFIX}${segmento}`;

export const servidor = setupServer(...handlersRoster, ...handlersEnlacesMotive);

export const sesion = { rol: Rol.JefeOperativo as Rol };

/** Valor para `vi.mock('@/context/SessionContext', ...)`. */
export const sesionFalsa = {
  useSession: () => ({
    sesion: { accessToken: mockAccessToken(sesion.rol) },
    usuario: { id: 'u1', rol: sesion.rol, audiencia: 'Interno' },
    logout: vi.fn(),
  }),
};

export const peticiones: { metodo: string; ruta: string; cuerpo?: unknown }[] = [];

export function iniciarServidor() {
  servidor.listen({ onUnhandledRequest: 'error' });
  servidor.events.on('request:start', async ({ request }) => {
    const { pathname } = new URL(request.url);
    const registro: { metodo: string; ruta: string; cuerpo?: unknown } = {
      metodo: request.method,
      ruta: pathname,
    };
    if (request.method === 'POST' || request.method === 'PUT') {
      registro.cuerpo = await request.clone().json();
    }
    peticiones.push(registro);
  });
}

export function reiniciarEntorno() {
  servidor.resetHandlers();
  reiniciarRosterMock();
  reiniciarEnlacesMotiveMock();
  sesion.rol = Rol.JefeOperativo;
  peticiones.length = 0;
}

export function renderizar(elemento: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Envoltorio = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return render(elemento, { wrapper: Envoltorio });
}

/** Peticiones a las seis operaciones del enlace de Motive. */
export const esPeticionMotive = (p: { ruta: string }) =>
  /enlace-motive|enlaces-motive|vehiculos-motive/.test(p.ruta);
