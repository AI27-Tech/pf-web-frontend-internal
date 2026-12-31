/*
 * Los estados de la ficha técnica salen de los componentes compartidos: el error del servidor
 * ofrece Reintentar, el 404 no, y el 403 dice la falta de permiso con una salida. En la línea de
 * tiempo del histórico cada fuente falla por separado y su 404 conserva Reintentar.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import type { ReactNode } from 'react';
import { LineaDeTiempoHistorico } from '@/features/viajes/historico/LineaDeTiempoHistorico';
import type { HistoricoQueryState } from '@/features/viajes/historico/useHistoricoViaje';
import { FichaTecnicaViaje } from '@/features/viajes/ficha/FichaTecnicaViaje';
import { ApiError } from '@/lib/api/errors';
import { restablecerCorte } from '@/lib/api/sessionCut';
import { API_PREFIX } from '@/lib/constants';

const path = (segment: string) => `${API_PREFIX}${segment}`;
const server = setupServer();

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({
    sesion: { accessToken: 'token-de-prueba' },
    usuario: { rol: 'monitorista' },
    logout: vi.fn(),
  }),
}));
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
  Link: ({ children }: { children?: ReactNode }) => <a href="/">{children}</a>,
}));

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  restablecerCorte();
});
afterAll(() => server.close());

function renderFicha() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <FichaTecnicaViaje id="VJ-20" />
    </QueryClientProvider>,
  );
}

function detalleResponde(status: number) {
  server.use(http.get(path('/viajes/:id/detalle'), () => new HttpResponse(null, { status })));
}

describe('FichaTecnicaViaje · estados compartidos', () => {
  it('muestra la carga como role="status" mientras espera', () => {
    server.use(http.get(path('/viajes/:id/detalle'), () => new Promise(() => {})));
    renderFicha();
    expect(screen.getByRole('status', { name: 'Cargando la ficha técnica' })).toBeInTheDocument();
  });

  it('falla del servidor: alerta con Reintentar', async () => {
    detalleResponde(500);
    renderFicha();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo cargar la ficha técnica del viaje.',
    );
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });

  it('404: «Viaje no encontrado» sin Reintentar y con salida a la lista', async () => {
    detalleResponde(404);
    renderFicha();
    expect(await screen.findByText('Viaje no encontrado')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Volver a viajes' })).toBeInTheDocument();
  });

  it('403: sin permiso con salida al detalle y sin Reintentar', async () => {
    detalleResponde(403);
    renderFicha();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No tienes permiso para ver la ficha técnica de este viaje.',
    );
    expect(screen.getByRole('button', { name: 'Volver al detalle' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
  });
});

function estadoCargado<T>(datos: T): HistoricoQueryState<T> {
  return {
    datos,
    cargando: false,
    vacio: true,
    esNoAutorizado: false,
    error: null,
    reintentar: () => undefined,
  };
}

function estadoConError(error: Error, reintentar: () => void): HistoricoQueryState<never> {
  return {
    datos: null,
    cargando: false,
    vacio: false,
    esNoAutorizado: false,
    error,
    reintentar,
  };
}

const bitacora = estadoCargado({
  items: [
    {
      id: 'BIT-1',
      viaje_id: 'VJ-20',
      texto: 'Nota de la bitácora',
      autor: 'Operador demo',
      ts: '2026-10-29T10:00:00.000Z',
    },
  ],
  cursor_siguiente: null,
});
const estadias = estadoCargado({
  items: [
    {
      id: 'EST-1',
      viaje_id: 'VJ-20',
      motivo: 'descanso' as const,
      eje_autorizacion: 'autorizada' as const,
      inicio: '2026-10-29T11:00:00.000Z',
      cierre: '2026-10-29T12:00:00.000Z',
    },
  ],
  cursor_siguiente: null,
});
const incidencias = estadoCargado({
  items: [
    {
      id: 'INC-1',
      viaje_id: 'VJ-20',
      tipo_interno: 'Desvío de ruta',
      estado: 'resuelta' as const,
      abierta_en: '2026-10-29T12:30:00.000Z',
      resuelta_en: '2026-10-29T13:00:00.000Z',
    },
  ],
  cursor_siguiente: null,
});

const FUENTES = [
  {
    fuente: 'bitacora',
    mensaje: 'No se pudo cargar la bitácora.',
    propio: 'Nota de la bitácora',
    otros: ['Descanso', 'Desvío de ruta'],
  },
  {
    fuente: 'estadias',
    mensaje: 'No se pudieron cargar las estadías.',
    propio: 'Descanso',
    otros: ['Nota de la bitácora', 'Desvío de ruta'],
  },
  {
    fuente: 'incidencias',
    mensaje: 'No se pudieron cargar las incidencias.',
    propio: 'Desvío de ruta',
    otros: ['Nota de la bitácora', 'Descanso'],
  },
] as const;

function renderLinea(fuente: (typeof FUENTES)[number]['fuente'], error: Error) {
  const reintentar = vi.fn();
  const fallida = estadoConError(error, reintentar);
  render(
    <LineaDeTiempoHistorico
      bitacora={fuente === 'bitacora' ? fallida : bitacora}
      estadias={fuente === 'estadias' ? fallida : estadias}
      incidencias={fuente === 'incidencias' ? fallida : incidencias}
    />,
  );
  return reintentar;
}

describe('Línea de tiempo del histórico · una fuente falla', () => {
  it.each(FUENTES)(
    '$fuente: muestra su error con Reintentar y sigue mostrando las otras dos',
    async ({ fuente, mensaje, propio, otros }) => {
      const reintentar = renderLinea(fuente, new ApiError('degradado', 'falla', 500));

      expect(await screen.findByText(mensaje)).toBeInTheDocument();
      const linea = screen.getByRole('list', { name: 'Histórico del viaje' });
      for (const texto of otros) expect(within(linea).getByText(texto)).toBeInTheDocument();
      expect(within(linea).queryByText(propio)).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
      expect(reintentar).toHaveBeenCalledTimes(1);
    },
  );
});

/** El 404 de un listado (a diferencia del de un viaje) es falla del listado: conserva Reintentar. */
describe('Línea de tiempo del histórico · 404 de un listado', () => {
  it.each(FUENTES)(
    '$fuente: muestra su mensaje y ofrece Reintentar',
    async ({ fuente, mensaje }) => {
      const reintentar = renderLinea(fuente, new ApiError('noEncontrado', 'no encontrado', 404));

      expect(await screen.findByText(mensaje)).toBeInTheDocument();
      expect(screen.queryByText('Viaje no encontrado')).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
      expect(reintentar).toHaveBeenCalled();
    },
  );
});
