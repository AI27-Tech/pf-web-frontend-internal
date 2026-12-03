/*
 * Posición de la escolta en el detalle del viaje (DEC-159, corte C, tracer.51).
 *
 * Cubren: dos unidades con hora y antigüedad, rumbo -1 ("sin rumbo") y 0, velocidad 0,
 * lista vacía como estado vacío, 503 como aviso, 403 que oculta la sección, y roles sin
 * acceso (REA, COT, EJE) que no ven la sección ni llaman al BFF. El mapa (Leaflet) se
 * sustituye: aquí se prueba la lógica, no el canvas.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import { SeccionPosicionesViaje } from '@/features/viajes/posiciones/SeccionPosicionesViaje';
import {
  antiguedadPosicion,
  formatearHoraPosicion,
  textoRumbo,
  textoVelocidad,
} from '@/features/viajes/posiciones/formatoPosicion';
import { API_PREFIX, leerCadenciaPolling, POSICIONES_POLLING_MS_DEFECTO } from '@/lib/constants';
import { posicionesDemo } from '@/mocks/posiciones';

const path = (segment: string) => `${API_PREFIX}${segment}`;
const server = setupServer();
const llamadas = { posiciones: 0 };

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({ sesion: { accessToken: 'token-de-prueba' } }),
}));

vi.mock('@/features/viajes/posiciones/MapaPosiciones', () => ({
  default: ({ marcas }: { marcas: { unidadId: string; etiqueta: string }[] }) => (
    <div data-testid="mapa">{marcas.map((m) => m.etiqueta).join('|')}</div>
  ),
}));

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  llamadas.posiciones = 0;
});
afterAll(() => server.close());

const ESCOLTA = {
  viaje_id: 'VJ-1',
  unidades: [
    {
      id: 'UN-1001',
      vehiculo_id: 'VH-1',
      custodios_ids: [],
      vehiculo: { economico: 'ECO-27', placas: 'XYZ-1' },
    },
  ],
};

function servir(posiciones: () => Response) {
  server.use(
    http.get(path('/viajes/:id/posiciones'), () => {
      llamadas.posiciones += 1;
      return posiciones();
    }),
    http.get(path('/viajes/:id/asignacion'), () => HttpResponse.json(ESCOLTA)),
  );
}

function pintar(rol: string, estado = 'EN_TRANSITO') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <SeccionPosicionesViaje viajeId="VJ-1" rol={rol} estado={estado} />
    </QueryClientProvider>,
  );
}

describe('formato de una posición', () => {
  it('hora en America/Mexico_City, 24 h, "30 nov 2026, 14:05"', () => {
    expect(formatearHoraPosicion('2026-11-30T20:05:00Z')).toBe('30 nov 2026, 14:05');
  });

  it('antigüedad relativa corta y nunca en futuro', () => {
    const ahora = new Date('2026-11-30T20:08:00Z');
    expect(antiguedadPosicion('2026-11-30T20:05:00Z', ahora)).toBe('hace 3 min');
    expect(antiguedadPosicion('2026-11-30T20:07:15Z', ahora)).toBe('hace 45 s');
    expect(antiguedadPosicion('2026-11-30T18:00:00Z', ahora)).toBe('hace 2 h');
    expect(antiguedadPosicion('2026-11-30T20:09:00Z', ahora)).toBe('ahora');
  });

  it('rumbo -1 o ausente es "sin rumbo"; 0 es un valor real', () => {
    expect(textoRumbo(-1)).toBe('sin rumbo');
    expect(textoRumbo(null)).toBe('sin rumbo');
    expect(textoRumbo(undefined)).toBe('sin rumbo');
    expect(textoRumbo(0)).toBe('0°');
    expect(textoVelocidad(0, 'motive')).toBe('0 km/h');
    expect(textoVelocidad(62, 'motive')).toBe('62 km/h');
    expect(textoVelocidad(62, 'otra')).toBe('62');
    expect(textoVelocidad(0)).toBe('0');
    expect(textoVelocidad(null, 'motive')).toBe('sin dato');
  });

  it('la cadencia del polling usa su propio defecto', () => {
    expect(leerCadenciaPolling(undefined, POSICIONES_POLLING_MS_DEFECTO)).toBe(30_000);
    expect(leerCadenciaPolling('5000', POSICIONES_POLLING_MS_DEFECTO)).toBe(5000);
  });
});

describe('SeccionPosicionesViaje', () => {
  it('lista dos unidades con nombre del roster o su id, hora, antigüedad, velocidad y rumbo', async () => {
    servir(() => HttpResponse.json({ viaje_id: 'VJ-1', posiciones: posicionesDemo() }));
    pintar('monitorista');

    const lista = await screen.findByRole('list', { name: 'Unidades de la escolta' });
    const items = within(lista).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('ECO-27 · XYZ-1');
    expect(items[0]).toHaveTextContent('hace 3 min');
    expect(items[0]).toHaveTextContent('Velocidad: 0 km/h · Rumbo: 0°');
    expect(items[1]).toHaveTextContent('UN-1002');
    expect(items[1]).toHaveTextContent('Rumbo: sin rumbo');
    expect(items[0]?.textContent).toMatch(/\d{1,2} \w{3} \d{4}, \d{2}:\d{2}/);
    expect(await screen.findByTestId('mapa')).toHaveTextContent('ECO-27 · XYZ-1|UN-1002');
    expect(screen.queryByText(/stale/i)).not.toBeInTheDocument();
  });

  it('lista vacía: estado vacío, no error', async () => {
    servir(() => HttpResponse.json({ viaje_id: 'VJ-1', posiciones: [] }));
    pintar('jefe_operativo', 'ASIGNADO');

    expect(await screen.findByText('Sin posición de la escolta')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('503 degradado: aviso y la sección sigue en pie', async () => {
    servir(() => HttpResponse.json({ mensaje: 'tracking no disponible' }, { status: 503 }));
    pintar('supervisor');

    expect(await screen.findByText(/seguimiento GPS no está disponible/)).toBeInTheDocument();
    expect(screen.getByText('Posición de la escolta')).toBeInTheDocument();
  });

  it('error genérico: bloque con reintento', async () => {
    servir(() => HttpResponse.json({ mensaje: 'x' }, { status: 400 }));
    pintar('coordinador');

    expect(
      await screen.findByText('No se pudo cargar la posición de la escolta.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });

  it('403 del BFF: la sección desaparece', async () => {
    servir(() => HttpResponse.json({ codigo: 'prohibido' }, { status: 403 }));
    pintar('administrador');

    await waitFor(() => expect(llamadas.posiciones).toBe(1));
    await waitFor(() =>
      expect(screen.queryByText('Posición de la escolta')).not.toBeInTheDocument(),
    );
  });

  it.each(['reaccion', 'cotizacion', 'ejecutivo'])(
    '%s no ve la sección ni llama al BFF',
    async (rol) => {
      servir(() => HttpResponse.json({ viaje_id: 'VJ-1', posiciones: posicionesDemo() }));
      const { container } = pintar(rol);

      await new Promise((r) => setTimeout(r, 20));
      expect(container).toBeEmptyDOMElement();
      expect(llamadas.posiciones).toBe(0);
    },
  );
});
