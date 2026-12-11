import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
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
let rolActual: Rol = Rol.JefeOperativo;

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({
    sesion: { accessToken: 'token-de-prueba' },
    usuario: { id: 'u1', rol: rolActual, audiencia: 'Interno' },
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
  rolActual = Rol.JefeOperativo;
  vi.useRealTimers();
});
afterAll(() => server.close());

const ABIERTA_EN = '2026-12-11T15:00:00.000Z';
type Condicion = { tipo: string; abierta_en: string };

function detalle(estado: string, condiciones: Condicion[] = []) {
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

function renderDetalle() {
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

async function avanzar(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

describe('E2-T14 · condición «Sin señal» en el detalle', () => {
  it('muestra el aviso con la fecha de apertura cuando SIN_SENAL está activa', async () => {
    server.use(
      http.get(path('/viajes/:id/detalle'), () =>
        HttpResponse.json(detalle('EN_TRANSITO', [{ tipo: 'SIN_SENAL', abierta_en: ABIERTA_EN }])),
      ),
    );

    renderDetalle();

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('Sin señal');
    expect(alerta).toHaveTextContent(formatearFechaHora(ABIERTA_EN));
    expect(screen.getByRole('heading')).toHaveTextContent('Sin señal');
  });

  it('no muestra «Sin incidencias» cuando SIN_SENAL está activa', async () => {
    server.use(
      http.get(path('/viajes/:id/detalle'), () =>
        HttpResponse.json(detalle('EN_TRANSITO', [{ tipo: 'SIN_SENAL', abierta_en: ABIERTA_EN }])),
      ),
    );

    renderDetalle();

    await screen.findByRole('alert');
    expect(screen.queryByText('Sin incidencias')).not.toBeInTheDocument();
  });

  it('muestra y retira la condición con el refresco, sin recargar', async () => {
    vi.useFakeTimers();
    let condiciones: Condicion[] = [];
    let llamadas = 0;
    server.use(
      http.get(path('/viajes/:id/detalle'), () => {
        llamadas += 1;
        return HttpResponse.json(detalle('EN_TRANSITO', condiciones));
      }),
    );

    renderDetalle();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByText('Sin incidencias')).toBeInTheDocument();

    condiciones = [{ tipo: 'SIN_SENAL', abierta_en: ABIERTA_EN }];
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100);
    });
    expect(llamadas).toBeGreaterThan(1);
    expect(screen.getByRole('alert')).toHaveTextContent('Sin señal');
    expect(screen.queryByText('Sin incidencias')).not.toBeInTheDocument();

    condiciones = [];
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('Sin incidencias')).toBeInTheDocument();
  });

  it('conserva el detalle cuando falla un refresco', async () => {
    vi.useFakeTimers();
    let llamadas = 0;
    server.use(
      http.get(path('/viajes/:id/detalle'), () => {
        llamadas += 1;
        if (llamadas === 1) {
          return HttpResponse.json(
            detalle('EN_TRANSITO', [{ tipo: 'SIN_SENAL', abierta_en: ABIERTA_EN }]),
          );
        }
        return HttpResponse.json({}, { status: 500 });
      }),
    );

    renderDetalle();
    await avanzar(0);
    expect(screen.getByRole('alert')).toHaveTextContent('Sin señal');

    await avanzar(15_000);
    await avanzar(100);

    expect(screen.getByRole('alert')).toHaveTextContent('Sin señal');
    expect(screen.queryByText('No se pudo cargar el detalle del viaje.')).not.toBeInTheDocument();
  });

  it('muestra «Sin incidencias» cuando no hay condiciones', async () => {
    server.use(
      http.get(path('/viajes/:id/detalle'), () => HttpResponse.json(detalle('EN_TRANSITO'))),
    );

    renderDetalle();

    expect(await screen.findByText('Sin incidencias')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('muestra incidencia y sin señal a la vez, sin «Sin incidencias»', async () => {
    server.use(
      http.get(path('/viajes/:id/detalle'), () =>
        HttpResponse.json(
          detalle('EN_TRANSITO', [
            { tipo: 'INCIDENCIA', abierta_en: ABIERTA_EN },
            { tipo: 'SIN_SENAL', abierta_en: ABIERTA_EN },
          ]),
        ),
      ),
    );

    renderDetalle();

    const alertas = await screen.findAllByRole('alert');
    expect(alertas).toHaveLength(2);
    const texto = alertas.map((alerta) => alerta.textContent).join(' ');
    expect(texto).toContain('Incidencia abierta');
    expect(texto).toContain('Sin señal');
    expect(screen.queryByText('Sin incidencias')).not.toBeInTheDocument();
  });

  it('no refresca un viaje terminal', async () => {
    vi.useFakeTimers();
    let llamadas = 0;
    server.use(
      http.get(path('/viajes/:id/detalle'), () => {
        llamadas += 1;
        return HttpResponse.json(detalle('CERRADO'));
      }),
    );

    renderDetalle();
    await avanzar(0);
    expect(llamadas).toBe(1);

    await avanzar(30_000);
    expect(llamadas).toBe(1);
  });

  it('conserva SinPermiso y no repite la consulta cuando el bff responde 403', async () => {
    rolActual = Rol.Ejecutivo;
    let llamadas = 0;
    server.use(
      http.get(path('/viajes/:id/detalle'), () => {
        llamadas += 1;
        return HttpResponse.json({}, { status: 403 });
      }),
    );

    renderDetalle();

    expect(await screen.findByRole('alert')).toHaveTextContent('No tienes permiso');
    expect(llamadas).toBe(1);
  });

  it('muestra una condición desconocida sin romper el detalle', async () => {
    server.use(
      http.get(path('/viajes/:id/detalle'), () =>
        HttpResponse.json(
          detalle('EN_TRANSITO', [{ tipo: 'CONDICION_FUTURA', abierta_en: ABIERTA_EN }]),
        ),
      ),
    );

    renderDetalle();

    expect(await screen.findByText('CONDICION_FUTURA')).toBeInTheDocument();
    expect(screen.queryByText('Sin incidencias')).not.toBeInTheDocument();
    expect(screen.queryByText('Sin señal')).not.toBeInTheDocument();
  });
});
