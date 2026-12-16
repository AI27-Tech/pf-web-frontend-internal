/*
 * Mapa del dashboard con varios viajes: cada viaje en curso del reporte pone su escolta en el
 * mapa, rotulada con su número, y un clic en el punto abre los paneles de ese viaje.
 * `onUnhandledRequest: 'error'`: leer la posición de un viaje que no está en curso fallaría.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import type { ReactNode } from 'react';
import { DashboardMonitoreo } from '@/features/monitoreo/dashboard/DashboardMonitoreo';
import { API_PREFIX } from '@/lib/constants';

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({
    sesion: { accessToken: 'token-de-prueba', usuario: { id: 'u-1', rol: 'administrador' } },
    usuario: { id: 'u-1', rol: 'administrador' },
  }),
}));
// El mapa real (Leaflet) no corre en jsdom: cada marca se pinta como un botón.
vi.mock('@/features/viajes/posiciones/MapaPosiciones', () => ({
  default: ({
    marcas,
    onMarcaClick,
  }: {
    marcas: { unidadId: string; etiqueta: string }[];
    onMarcaClick?: (unidadId: string) => void;
  }) => (
    <div role="region" aria-label="Mapa de las escoltas en curso">
      {marcas.map((m) => (
        <button key={m.unidadId} type="button" onClick={() => onMarcaClick?.(m.unidadId)}>
          {`Punto ${m.etiqueta}`}
        </button>
      ))}
    </div>
  ),
}));
// Los paneles del viaje tienen sus propias pruebas: aquí solo importa cuál se abre.
vi.mock('@/features/monitoreo/dashboard/PanelDetalleViaje', () => ({
  PanelDetalleViaje: ({ viajeId }: { viajeId: string }) => <p>{`Detalle de ${viajeId}`}</p>,
}));
vi.mock('@/features/monitoreo/dashboard/PanelHistoricoViaje', () => ({
  PanelHistoricoViaje: () => null,
}));
vi.mock('@/features/monitoreo/dashboard/PanelRutaViaje', () => ({ PanelRutaViaje: () => null }));
vi.mock('@/features/monitoreo/dashboard/MenuAccionesViaje', () => ({
  MenuAccionesViaje: () => null,
}));

const path = (segment: string) => `${API_PREFIX}${segment}`;
const server = setupServer();
const leidos: string[] = [];

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  leidos.length = 0;
});
afterAll(() => server.close());

const FILAS = [
  { viaje_id: 'VJ-A', estado: 'EN_TRANSITO', creado_en: '2026-11-04T06:00:00.000Z' },
  { viaje_id: 'VJ-B', estado: 'EN_EMBARQUE', creado_en: '2026-11-04T07:00:00.000Z' },
  { viaje_id: 'VJ-C', estado: 'ASIGNADO', creado_en: '2026-11-04T08:00:00.000Z' },
];
const UNIDAD = { 'VJ-A': 'UN-A', 'VJ-B': 'UN-B' } as Record<string, string>;

function servir() {
  server.use(
    http.get(path('/reportes/viajes'), () =>
      HttpResponse.json({ filas: FILAS, total: FILAS.length, proyeccion_al: null }),
    ),
    http.get(path('/viajes/:id/posiciones'), ({ params }) => {
      const id = params['id'] as string;
      leidos.push(id);
      return HttpResponse.json({
        viaje_id: id,
        posiciones: UNIDAD[id]
          ? [
              {
                unidad_id: UNIDAD[id],
                fuente: 'motive',
                objeto: 'unidad',
                lat: 19.4,
                lon: -99.1,
                located_at: '2026-11-04T09:59:00.000Z',
                received_at: '2026-11-04T09:59:02.000Z',
              },
            ]
          : [],
      });
    }),
    http.get(path('/viajes/:id/asignacion'), ({ params }) => {
      const unidad = UNIDAD[params['id'] as string];
      return HttpResponse.json({
        unidades: unidad
          ? [
              {
                id: unidad,
                vehiculo_id: `V-${unidad}`,
                vehiculo: { economico: unidad },
                custodios_ids: [],
              },
            ]
          : [],
      });
    }),
  );
}

function renderDashboard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return render(<DashboardMonitoreo />, { wrapper: Wrapper });
}

describe('mapa del dashboard con varios viajes', () => {
  it('pone un punto por cada viaje en curso, rotulado con su número, y no lee los demás', async () => {
    servir();
    renderDashboard();
    expect(await screen.findByRole('button', { name: 'Punto VJ-A' })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Punto VJ-B' })).toBeInTheDocument();
    // VJ-C está asignado, no en curso: no se pide su posición.
    expect(leidos.sort()).toEqual(['VJ-A', 'VJ-B']);
  });

  it('un clic en el punto de un viaje abre el detalle de ESE viaje', async () => {
    servir();
    renderDashboard();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Punto VJ-B' }));
    await waitFor(() => expect(screen.getByText('Detalle de VJ-B')).toBeInTheDocument());
    expect(screen.queryByText('Detalle de VJ-A')).not.toBeInTheDocument();
  });

  it('un viaje abierto sin posición explica por qué el mapa no lo muestra', async () => {
    servir();
    renderDashboard();
    const user = userEvent.setup();
    await screen.findByRole('button', { name: 'Punto VJ-A' });
    await user.click(await screen.findByRole('row', { name: /VJ-C/ }));
    expect(await screen.findByText('Sin posición de la escolta')).toBeInTheDocument();
  });
});
