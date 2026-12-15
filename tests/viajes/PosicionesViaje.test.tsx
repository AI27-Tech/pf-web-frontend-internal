/*
 * Posición de la escolta en el detalle del viaje (DEC-159, corte C).
 *
 * Cubren: dos unidades con hora y antigüedad, rumbo -1 ("sin rumbo") y 0, velocidad 0,
 * lista vacía como estado vacío, 503 como aviso, 403 que oculta la sección, 404 sin datos
 * anteriores, delegación de 401 y roles sin acceso (REA, COT, EJE). El mapa (Leaflet) se
 * sustituye aquí; sus marcadores y encuadre se prueban en MapaPosiciones.test.tsx y el
 * ciclo del polling en PosicionesPolling.test.tsx.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import { SeccionPosicionesViaje } from '@/features/viajes/posiciones/SeccionPosicionesViaje';
import {
  textoMovimiento,
  textoRumbo,
  textoVelocidad,
} from '@/features/viajes/posiciones/formatoPosicion';
import { onCut, restablecerCorte } from '@/lib/api/sessionCut';
import { tokenStore } from '@/lib/api/tokenStore';
import { API_PREFIX, leerCadenciaPolling, POSICIONES_POLLING_MS_DEFECTO } from '@/lib/constants';
import { DIRECCION_DEMO, posicionesDemo, posicionesMovimientoDemo } from '@/mocks/posiciones';

const path = (segment: string) => `${API_PREFIX}${segment}`;
const server = setupServer();
const llamadas = { posiciones: 0 };

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({ sesion: { accessToken: 'token-de-prueba' } }),
}));

vi.mock('@/features/viajes/posiciones/MapaPosiciones', () => ({
  default: ({
    marcas,
  }: {
    marcas: { unidadId: string; etiqueta: string; ultimaConocida?: boolean }[];
  }) => (
    <div
      data-testid="mapa"
      data-ultima-conocida={String(marcas.every((m) => m.ultimaConocida === true))}
    >
      {marcas.map((m) => m.etiqueta).join('|')}
    </div>
  ),
}));

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  llamadas.posiciones = 0;
  restablecerCorte();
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
  const vista = render(
    <QueryClientProvider client={queryClient}>
      <SeccionPosicionesViaje viajeId="VJ-1" rol={rol} estado={estado} />
    </QueryClientProvider>,
  );
  return { ...vista, queryClient };
}

describe('formato de una posición', () => {
  it('rumbo -1 o ausente es "sin rumbo"; 0 es un valor real', () => {
    expect(textoRumbo(-1)).toBe('sin rumbo');
    expect(textoRumbo(null)).toBe('sin rumbo');
    expect(textoRumbo(undefined)).toBe('sin rumbo');
    expect(textoRumbo(0)).toBe('0°');
    expect(textoVelocidad(0)).toBe('0');
    expect(textoVelocidad(62)).toBe('62');
    expect(textoVelocidad(null)).toBe('sin dato');
    expect(textoVelocidad(undefined)).toBe('sin dato');
  });

  it('texto de cada movimiento; sin movimiento no hay estado', () => {
    const iso = '2026-12-15T20:05:00.000Z'; // 14:05 en America/Mexico_City
    expect(textoMovimiento('en_marcha', iso)).toBe('En marcha');
    expect(textoMovimiento('detenido', iso)).toBe('Detenido');
    expect(textoMovimiento('estacionado', iso)).toBe('Estacionado desde 14:05');
    expect(textoMovimiento('sin_senal', iso)).toBe('Sin señal desde 14:05');
    expect(textoMovimiento(undefined, iso)).toBeNull();
    expect(textoMovimiento(null, iso)).toBeNull();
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
    expect(items[0]).toHaveTextContent('Velocidad: 0 · Rumbo: 0°');
    expect(items[1]).toHaveTextContent('UN-1002');
    expect(items[1]).toHaveTextContent('Rumbo: sin rumbo');
    expect(items[0]?.textContent).toMatch(/\d{1,2} \w{3} \d{4}, \d{2}:\d{2}/);
    expect(await screen.findByTestId('mapa')).toHaveTextContent('ECO-27 · XYZ-1|UN-1002');
    expect(screen.queryByText(/stale/i)).not.toBeInTheDocument();
  });

  it('muestra el estado de cada unidad junto a su hora; solo «sin señal» lleva advertencia', async () => {
    servir(() => HttpResponse.json({ viaje_id: 'VJ-1', posiciones: posicionesMovimientoDemo() }));
    pintar('monitorista');

    const lista = await screen.findByRole('list', { name: 'Unidades de la escolta' });
    const [detenido, enMarcha, estacionado, sinSenal, sinMovimiento] =
      within(lista).getAllByRole('listitem');
    const advertencia = (item: HTMLElement | undefined) =>
      item?.querySelector('.lucide-triangle-alert, .lucide-alert-triangle');

    expect(detenido).toHaveTextContent('Detenido');
    expect(enMarcha).toHaveTextContent('En marcha');
    expect(estacionado).toHaveTextContent(/Estacionado desde \d{2}:\d{2}/);
    expect(sinSenal).toHaveTextContent(/Sin señal desde \d{2}:\d{2}/);
    for (const item of [detenido, enMarcha, estacionado, sinMovimiento]) {
      expect(advertencia(item)).toBeNull();
    }
    expect(advertencia(sinSenal)).not.toBeNull();
    expect(sinMovimiento).not.toHaveTextContent(/En marcha|Detenido|Estacionado|Sin señal/);
  });

  it('la dirección va en la lista cuando viene y no se pinta con null o ausente', async () => {
    servir(() => HttpResponse.json({ viaje_id: 'VJ-1', posiciones: posicionesDemo() }));
    pintar('monitorista');

    const lista = await screen.findByRole('list', { name: 'Unidades de la escolta' });
    const [conDireccion, sinDireccion] = within(lista).getAllByRole('listitem');
    expect(conDireccion).toHaveTextContent(DIRECCION_DEMO);
    expect(sinDireccion).not.toHaveTextContent(DIRECCION_DEMO);
    expect(within(lista).getAllByText(DIRECCION_DEMO)).toHaveLength(1);
  });

  it('lista vacía: estado vacío, no error', async () => {
    servir(() => HttpResponse.json({ viaje_id: 'VJ-1', posiciones: [] }));
    pintar('jefe_operativo', 'ASIGNADO');

    expect(await screen.findByText('Sin posición de la escolta')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('503 degradado sin lectura previa: aviso que no afirma falta de GPS y la sección sigue en pie', async () => {
    servir(() => HttpResponse.json({ mensaje: 'tracking no disponible' }, { status: 503 }));
    pintar('supervisor');

    expect(
      await screen.findByText(/No se pudo consultar la posición de la escolta por ahora/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/GPS/)).not.toBeInTheDocument();
    expect(screen.queryByText('Última posición conocida')).not.toBeInTheDocument();
    expect(screen.getByText('Posición de la escolta')).toBeInTheDocument();
  });

  it('503 posterior a una lectura exitosa conserva las marcas como «Última posición conocida»', async () => {
    let responder = () => HttpResponse.json({ viaje_id: 'VJ-1', posiciones: posicionesDemo() });
    servir(() => responder());
    const { queryClient } = pintar('monitorista');

    expect(await screen.findByTestId('mapa')).not.toHaveAttribute('data-ultima-conocida', 'true');
    expect(screen.queryByText('Última posición conocida')).not.toBeInTheDocument();

    responder = () => HttpResponse.json({ mensaje: 'tracking no disponible' }, { status: 503 });
    await act(async () => {
      await queryClient.refetchQueries({ queryKey: ['viaje', 'VJ-1', 'posiciones'] });
    });

    expect(
      await screen.findByText(/Se muestra la última posición conocida de cada unidad/),
    ).toBeInTheDocument();
    expect(screen.getByTestId('mapa')).toHaveTextContent('ECO-27 · XYZ-1|UN-1002');
    expect(screen.getByTestId('mapa')).toHaveAttribute('data-ultima-conocida', 'true');
    const items = within(screen.getByRole('list', { name: 'Unidades de la escolta' })).getAllByRole(
      'listitem',
    );
    for (const item of items) expect(item).toHaveTextContent('Última posición conocida');

    responder = () => HttpResponse.json({ viaje_id: 'VJ-1', posiciones: posicionesDemo() });
    await act(async () => {
      await queryClient.refetchQueries({ queryKey: ['viaje', 'VJ-1', 'posiciones'] });
    });
    await waitFor(() =>
      expect(screen.queryByText('Última posición conocida')).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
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

  it('404 posterior a una lectura exitosa retira las marcas y la lista anteriores', async () => {
    let responder = () => HttpResponse.json({ viaje_id: 'VJ-1', posiciones: posicionesDemo() });
    servir(() => responder());
    const { queryClient } = pintar('monitorista');

    expect(await screen.findByTestId('mapa')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Unidades de la escolta' })).toBeInTheDocument();

    responder = () => HttpResponse.json({ mensaje: 'no existe' }, { status: 404 });
    await act(async () => {
      await queryClient.refetchQueries({ queryKey: ['viaje', 'VJ-1', 'posiciones'] });
    });

    await waitFor(() => expect(screen.queryByTestId('mapa')).not.toBeInTheDocument());
    expect(screen.queryByRole('list', { name: 'Unidades de la escolta' })).not.toBeInTheDocument();
    expect(screen.getByText('Viaje no encontrado')).toBeInTheDocument();
  });

  it('401 delega el corte al flujo de sesión', async () => {
    restablecerCorte();
    tokenStore.limpiar();
    const motivos: string[] = [];
    const desuscribir = onCut((motivo) => motivos.push(motivo));
    try {
      servir(() => HttpResponse.json({ mensaje: 'no autorizado' }, { status: 401 }));
      pintar('monitorista');

      await waitFor(() => expect(motivos).toEqual(['sesion_finalizada']));
    } finally {
      desuscribir();
      restablecerCorte();
    }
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
