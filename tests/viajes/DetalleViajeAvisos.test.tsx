/*
 * Caracterización del orden de los avisos del detalle del viaje (spec `viajes-secciones-y-avisos`,
 * tarea 6.3). Fija el orden de arriba hacia abajo para que la división de `DetalleViaje.tsx`
 * no lo cambie: INCIDENCIA → SIN_SENAL → canal caído → emergencias → resultado de la
 * activación de emergencia.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import type { ReactNode } from 'react';
import { DetalleViaje } from '@/features/viajes/detalle/DetalleViaje';
import { ActivacionEmergenciaContext } from '@/features/viajes/activacionEmergenciaContexto';
import { API_PREFIX } from '@/lib/constants';

const path = (segment: string) => `${API_PREFIX}${segment}`;

vi.mock('@/features/viajes/posiciones/SeccionPosicionesViaje', () => ({
  SeccionPosicionesViaje: () => null,
}));
vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({
    sesion: { accessToken: 'token-de-prueba' },
    usuario: { id: 'u-1', rol: 'monitorista' },
    logout: vi.fn(),
  }),
}));
vi.mock('@tanstack/react-router', async () => {
  const { createElement } = await import('react');
  return {
    useNavigate: () => vi.fn(),
    Link: ({ to, children }: { to: string; children?: unknown }) =>
      createElement('a', { href: to }, children as never),
  };
});

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const detalle = {
  viaje: {
    id: 'VJ-9',
    estado: 'EN_TRANSITO',
    origen: 'Origen de prueba',
    destinos: [{ nombre: 'Destino 1', numero_envio: 'ENV-9' }],
    fecha_hora_servicio: '2026-11-20T10:00:00Z',
    creado_en: '2026-11-19T10:00:00Z',
  },
  condiciones_activas: [
    { tipo: 'SIN_SENAL', abierta_en: '2026-11-20T11:00:00Z' },
    { tipo: 'INCIDENCIA', abierta_en: '2026-11-20T10:30:00Z' },
  ],
  canal: { estado: 'caido', desde: '2026-11-20T12:00:00Z' },
};

describe('DetalleViaje: orden de los avisos', () => {
  it('INCIDENCIA, SIN_SENAL, canal caído, emergencias y activación, en ese orden', async () => {
    server.use(
      http.get(path('/viajes/:id/detalle'), () => HttpResponse.json(detalle)),
      http.get(path('/panel/viajes/:id/emergencias'), () =>
        HttpResponse.json({ items: [{ id: 'em-1', estado: 'abierta' }] }),
      ),
    );
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const Wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>
        <ActivacionEmergenciaContext.Provider
          value={{
            casoActivado: null,
            aviso: { tipo: 'danger', mensaje: 'No se pudo activar la emergencia.' },
            cerrarAviso: () => {},
          }}
        >
          {children}
        </ActivacionEmergenciaContext.Provider>
      </QueryClientProvider>
    );
    render(<DetalleViaje id="VJ-9" />, { wrapper: Wrapper });

    const orden = [
      await screen.findByText(/Incidencia abierta desde/),
      await screen.findByText(/Sin señal de la escolta desde/),
      await screen.findByText(/Sin conexión con el proveedor desde/),
      await screen.findByText('Emergencia activa'),
      await screen.findByText('No se pudo activar la emergencia.'),
    ];
    orden.slice(1).forEach((aviso, i) => {
      expect(
        orden[i]!.compareDocumentPosition(aviso) & Node.DOCUMENT_POSITION_FOLLOWING,
        `aviso ${i} antes que ${i + 1}`,
      ).toBeTruthy();
    });
  });
});
