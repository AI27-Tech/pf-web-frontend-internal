import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { act, type ReactNode } from 'react';
import { Rol } from '@ai27-tech/contracts/roles';

import { DetalleViaje } from '@/features/viajes/detalle/DetalleViaje';
import { ViajeShell } from '@/features/viajes/ViajeShell';
import { API_PREFIX } from '@/lib/constants';
import { formatearFechaHora } from '@/lib/fechas';

const path = (segment: string) => `${API_PREFIX}${segment}`;
const server = setupServer();
let currentRole: Rol = Rol.JefeOperativo;

// La sección de posiciones pide `/posiciones`; aquí no se ejercita.
vi.mock('@/features/viajes/posiciones/SeccionPosicionesViaje', () => ({
  SeccionPosicionesViaje: () => null,
}));

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({
    sesion: { accessToken: 'token-de-prueba' },
    usuario: { id: 'u1', rol: currentRole, audiencia: 'Interno' },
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

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  currentRole = Rol.JefeOperativo;
  // Devuelve el foco a la detección por `visibilitychange` del navegador.
  focusManager.setFocused(undefined);
  vi.useRealTimers();
});
afterAll(() => server.close());

const ABIERTA_EN = '2026-12-11T15:00:00.000Z';
type Condicion = { tipo: string; abierta_en: string };

function tripDetail(estado: string, condiciones: Condicion[] = []) {
  return {
    viaje: {
      id: 'VJ-14',
      estado,
      origen: 'Origen de prueba',
      destinos: [{ nombre: 'Destino de prueba', numero_envio: 'ENV-14' }],
      fecha_hora_servicio: '2026-12-11T10:00:00.000Z',
      creado_en: '2026-12-11T08:00:00.000Z',
    },
    condiciones_activas: condiciones,
  };
}

function renderDetail() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return render(
    <ViajeShell id="VJ-14" seccion="detalle">
      <DetalleViaje id="VJ-14" />
    </ViajeShell>,
    { wrapper: Wrapper },
  );
}

async function advanceTimers(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

describe('E2-T14 · condición «Sin señal» en el detalle', () => {
  it('muestra el aviso con la fecha de apertura cuando SIN_SENAL está activa', async () => {
    server.use(
      http.get(path('/viajes/:id/detalle'), () =>
        HttpResponse.json(
          tripDetail('EN_TRANSITO', [{ tipo: 'SIN_SENAL', abierta_en: ABIERTA_EN }]),
        ),
      ),
    );

    renderDetail();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Sin señal');
    expect(alert).toHaveTextContent(formatearFechaHora(ABIERTA_EN));
    expect(screen.getByRole('heading')).toHaveTextContent('Sin señal');
  });

  it('no muestra «Sin incidencias» cuando SIN_SENAL está activa', async () => {
    server.use(
      http.get(path('/viajes/:id/detalle'), () =>
        HttpResponse.json(
          tripDetail('EN_TRANSITO', [{ tipo: 'SIN_SENAL', abierta_en: ABIERTA_EN }]),
        ),
      ),
    );

    renderDetail();

    await screen.findByRole('alert');
    expect(screen.queryByText('Sin incidencias')).not.toBeInTheDocument();
  });

  it('muestra y retira la condición con el refresco, sin recargar', async () => {
    vi.useFakeTimers();
    let condiciones: Condicion[] = [];
    let requestCount = 0;
    server.use(
      http.get(path('/viajes/:id/detalle'), () => {
        requestCount += 1;
        return HttpResponse.json(tripDetail('EN_TRANSITO', condiciones));
      }),
    );

    renderDetail();
    await advanceTimers(0);
    expect(screen.getByText('Sin incidencias')).toBeInTheDocument();

    condiciones = [{ tipo: 'SIN_SENAL', abierta_en: ABIERTA_EN }];
    await advanceTimers(15_000);
    await advanceTimers(0);
    await advanceTimers(100);
    expect(requestCount).toBeGreaterThan(1);
    expect(screen.getByRole('alert')).toHaveTextContent('Sin señal');
    expect(screen.queryByText('Sin incidencias')).not.toBeInTheDocument();

    condiciones = [];
    await advanceTimers(15_000);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('Sin incidencias')).toBeInTheDocument();
  });

  it('conserva el detalle cuando falla un refresco', async () => {
    vi.useFakeTimers();
    let requestCount = 0;
    server.use(
      http.get(path('/viajes/:id/detalle'), () => {
        requestCount += 1;
        if (requestCount === 1) {
          return HttpResponse.json(
            tripDetail('EN_TRANSITO', [{ tipo: 'SIN_SENAL', abierta_en: ABIERTA_EN }]),
          );
        }
        return HttpResponse.json({}, { status: 500 });
      }),
    );

    renderDetail();
    await advanceTimers(0);
    expect(screen.getByRole('alert')).toHaveTextContent('Sin señal');

    await advanceTimers(15_000);
    await advanceTimers(100);

    // El refresco con 500 sí ocurrió; sin esta aserción la prueba pasaría sin intervalo.
    expect(requestCount).toBe(2);
    expect(screen.getByRole('alert')).toHaveTextContent('Sin señal');
    expect(screen.queryByText('No se pudo cargar el detalle del viaje.')).not.toBeInTheDocument();
    // Un solo fallo no basta para marcar el detalle como desactualizado.
    expect(screen.queryByText('No se pudo actualizar')).not.toBeInTheDocument();
  });

  it('avisa que el detalle puede estar viejo tras dos fallos seguidos y lo retira al recuperarse', async () => {
    vi.useFakeTimers();
    let requestCount = 0;
    server.use(
      http.get(path('/viajes/:id/detalle'), () => {
        requestCount += 1;
        if (requestCount === 1) {
          return HttpResponse.json(
            tripDetail('EN_TRANSITO', [{ tipo: 'SIN_SENAL', abierta_en: ABIERTA_EN }]),
          );
        }
        if (requestCount <= 3) {
          return HttpResponse.json({}, { status: 500 });
        }
        return HttpResponse.json(tripDetail('EN_TRANSITO'));
      }),
    );

    renderDetail();
    await advanceTimers(0);

    await advanceTimers(15_000);
    await advanceTimers(100);
    expect(requestCount).toBe(2);
    expect(screen.queryByText('No se pudo actualizar')).not.toBeInTheDocument();

    await advanceTimers(15_000);
    await advanceTimers(100);
    expect(requestCount).toBe(3);
    expect(screen.getByText('No se pudo actualizar')).toBeInTheDocument();
    // El último detalle recibido sigue visible debajo del aviso.
    expect(screen.getByText(/Sin señal de la escolta desde/)).toBeInTheDocument();

    await advanceTimers(15_000);
    await advanceTimers(100);
    expect(requestCount).toBe(4);
    expect(screen.queryByText('No se pudo actualizar')).not.toBeInTheDocument();
    expect(screen.getByText('Sin incidencias')).toBeInTheDocument();
  });

  it('reintenta en el ciclo siguiente después de un fallo', async () => {
    vi.useFakeTimers();
    let requestCount = 0;
    server.use(
      http.get(path('/viajes/:id/detalle'), () => {
        requestCount += 1;
        if (requestCount === 1) {
          return HttpResponse.json(
            tripDetail('EN_TRANSITO', [{ tipo: 'SIN_SENAL', abierta_en: ABIERTA_EN }]),
          );
        }
        if (requestCount === 2) {
          return HttpResponse.json({}, { status: 500 });
        }
        return HttpResponse.json(tripDetail('EN_TRANSITO'));
      }),
    );

    renderDetail();
    await advanceTimers(0);
    expect(screen.getByRole('alert')).toHaveTextContent('Sin señal');

    await advanceTimers(15_000);
    await advanceTimers(100);
    expect(screen.getByRole('alert')).toHaveTextContent('Sin señal');

    await advanceTimers(15_000);
    await advanceTimers(100);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('Sin incidencias')).toBeInTheDocument();
    expect(requestCount).toBeGreaterThanOrEqual(3);
  });

  it('muestra «Sin incidencias» cuando no hay condiciones', async () => {
    server.use(
      http.get(path('/viajes/:id/detalle'), () => HttpResponse.json(tripDetail('EN_TRANSITO'))),
    );

    renderDetail();

    expect(await screen.findByText('Sin incidencias')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('muestra incidencia y sin señal a la vez, sin «Sin incidencias»', async () => {
    server.use(
      http.get(path('/viajes/:id/detalle'), () =>
        HttpResponse.json(
          tripDetail('EN_TRANSITO', [
            { tipo: 'INCIDENCIA', abierta_en: ABIERTA_EN },
            { tipo: 'SIN_SENAL', abierta_en: ABIERTA_EN },
          ]),
        ),
      ),
    );

    renderDetail();

    const alerts = await screen.findAllByRole('alert');
    expect(alerts).toHaveLength(2);
    const text = alerts.map((alert) => alert.textContent).join(' ');
    expect(text).toContain('Incidencia abierta');
    expect(text).toContain('Sin señal');
    expect(screen.queryByText('Sin incidencias')).not.toBeInTheDocument();
    const heading = screen.getByRole('heading');
    expect(heading).toHaveTextContent('Incidencia');
    expect(heading).toHaveTextContent('Sin señal');
  });

  it('muestra la incidencia sin el aviso de sin señal', async () => {
    server.use(
      http.get(path('/viajes/:id/detalle'), () =>
        HttpResponse.json(
          tripDetail('EN_TRANSITO', [{ tipo: 'INCIDENCIA', abierta_en: ABIERTA_EN }]),
        ),
      ),
    );

    renderDetail();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Incidencia abierta');
    expect(screen.queryByText('Sin señal')).not.toBeInTheDocument();
  });

  it('no refresca un viaje terminal', async () => {
    vi.useFakeTimers();
    let requestCount = 0;
    server.use(
      http.get(path('/viajes/:id/detalle'), () => {
        requestCount += 1;
        return HttpResponse.json(tripDetail('CERRADO'));
      }),
    );

    renderDetail();
    await advanceTimers(0);
    expect(requestCount).toBe(1);

    await advanceTimers(30_000);
    expect(requestCount).toBe(1);
  });

  it('conserva SinPermiso y no repite la consulta cuando el bff responde 403', async () => {
    vi.useFakeTimers();
    currentRole = Rol.Ejecutivo;
    let requestCount = 0;
    server.use(
      http.get(path('/viajes/:id/detalle'), () => {
        requestCount += 1;
        return HttpResponse.json({}, { status: 403 });
      }),
    );

    renderDetail();
    await advanceTimers(0);

    expect(screen.getByRole('alert')).toHaveTextContent('No tienes permiso');
    expect(requestCount).toBe(1);
    await advanceTimers(30_000);
    expect(requestCount).toBe(1);
  });

  it('oculta los datos previos si el bff retira el acceso en un refresco', async () => {
    vi.useFakeTimers();
    currentRole = Rol.Ejecutivo;
    let requestCount = 0;
    server.use(
      http.get(path('/viajes/:id/detalle'), () => {
        requestCount += 1;
        if (requestCount === 1) {
          return HttpResponse.json(
            tripDetail('EN_TRANSITO', [{ tipo: 'SIN_SENAL', abierta_en: ABIERTA_EN }]),
          );
        }
        return HttpResponse.json({}, { status: 403 });
      }),
    );

    renderDetail();
    await advanceTimers(0);
    expect(screen.getByRole('heading')).toHaveTextContent('Sin señal');

    await advanceTimers(15_000);
    await advanceTimers(100);

    expect(screen.getByRole('alert')).toHaveTextContent('No tienes permiso');
    // SinPermiso agrega su propio título: se comprueba que ya no haya un título de sin señal.
    expect(screen.queryByRole('heading', { name: /sin señal/i })).not.toBeInTheDocument();
    expect(screen.queryByText('Sin incidencias')).not.toBeInTheDocument();
    // Perdido el acceso, el polling se detiene: no se vuelve a pedir el detalle.
    expect(requestCount).toBe(2);
    await advanceTimers(30_000);
    expect(requestCount).toBe(2);
  });

  it('muestra Viaje no encontrado cuando el bff responde 404', async () => {
    server.use(http.get(path('/viajes/:id/detalle'), () => HttpResponse.json({}, { status: 404 })));

    renderDetail();

    expect(await screen.findByText('Viaje no encontrado')).toBeInTheDocument();
  });

  it('oculta los datos previos y detiene el refresco si el viaje sale del alcance (404)', async () => {
    vi.useFakeTimers();
    let requestCount = 0;
    server.use(
      http.get(path('/viajes/:id/detalle'), () => {
        requestCount += 1;
        if (requestCount === 1) {
          return HttpResponse.json(
            tripDetail('EN_TRANSITO', [{ tipo: 'SIN_SENAL', abierta_en: ABIERTA_EN }]),
          );
        }
        // Reasignado fuera del alcance del monitorista (DEC-149): el bff responde 404.
        return HttpResponse.json({}, { status: 404 });
      }),
    );

    renderDetail();
    await advanceTimers(0);
    expect(screen.getByRole('heading')).toHaveTextContent('Sin señal');

    await advanceTimers(15_000);
    await advanceTimers(100);

    expect(screen.getByText('Viaje no encontrado')).toBeInTheDocument();
    expect(screen.queryByText('Sin señal')).not.toBeInTheDocument();
    expect(screen.queryByText('Sin incidencias')).not.toBeInTheDocument();
    expect(requestCount).toBe(2);
    await advanceTimers(30_000);
    expect(requestCount).toBe(2);
  });

  it('no refresca con la pestaña oculta y reanuda al volver', async () => {
    vi.useFakeTimers();
    let requestCount = 0;
    server.use(
      http.get(path('/viajes/:id/detalle'), () => {
        requestCount += 1;
        return HttpResponse.json(tripDetail('EN_TRANSITO'));
      }),
    );

    renderDetail();
    await advanceTimers(0);
    expect(requestCount).toBe(1);

    act(() => focusManager.setFocused(false));
    await advanceTimers(45_000);
    expect(requestCount).toBe(1);

    act(() => focusManager.setFocused(true));
    await advanceTimers(15_000);
    await advanceTimers(100);
    expect(requestCount).toBeGreaterThan(1);
  });

  it('muestra una condición desconocida sin romper el detalle', async () => {
    server.use(
      http.get(path('/viajes/:id/detalle'), () =>
        HttpResponse.json(
          tripDetail('EN_TRANSITO', [{ tipo: 'CONDICION_FUTURA', abierta_en: ABIERTA_EN }]),
        ),
      ),
    );

    renderDetail();

    expect(await screen.findByText('CONDICION_FUTURA')).toBeInTheDocument();
    expect(screen.queryByText('Sin incidencias')).not.toBeInTheDocument();
    expect(screen.queryByText('Sin señal')).not.toBeInTheDocument();
  });
});
