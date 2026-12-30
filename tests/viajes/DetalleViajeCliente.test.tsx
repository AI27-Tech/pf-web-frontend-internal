/*
 * Cliente en el detalle del viaje (DEC-184, `ViajeInterno.cliente`, tracer.57).
 *
 * Mismo criterio que la bandeja: nombre; si falta, el id; sin cliente, un guion. El detalle no
 * pide `/clientes` (el servidor de prueba falla ante cualquier petición no declarada).
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import type { ReactNode } from 'react';
import { DetalleViaje } from '@/features/viajes/detalle/DetalleViaje';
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

function detalle(cliente: Record<string, unknown> | undefined, clienteId: string | null) {
  return {
    viaje: {
      id: 'VJ-9',
      estado: 'APROBADO',
      origen: 'Origen de prueba',
      destinos: [{ nombre: 'Destino 1', numero_envio: 'ENV-9' }],
      fecha_hora_servicio: '2026-11-20T10:00:00Z',
      creado_en: '2026-11-19T10:00:00Z',
      cliente_id: clienteId,
      ...(cliente && { cliente }),
    },
    condiciones_activas: [],
  };
}

async function montar(cuerpo: ReturnType<typeof detalle>) {
  server.use(
    http.get(path('/viajes/:id/detalle'), () => HttpResponse.json(cuerpo)),
    http.get(path('/panel/viajes/:id/emergencias'), () => HttpResponse.json({ items: [] })),
  );
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  render(<DetalleViaje id="VJ-9" />, { wrapper: Wrapper });
  const datos = await screen.findByLabelText('Datos del servicio');
  return within(datos);
}

describe('DetalleViaje: cliente', () => {
  it('muestra el nombre del cliente', async () => {
    const datos = await montar(detalle({ id: 'CLI-1002', nombre: 'Cliente Centro' }, 'CLI-1002'));
    expect(datos.getByText('Cliente Centro')).toBeInTheDocument();
    expect(datos.queryByText('CLI-1002')).not.toBeInTheDocument();
  });

  it('sin nombre, muestra el id del cliente', async () => {
    const datos = await montar(detalle({ id: 'CLI-9999' }, 'CLI-9999'));
    expect(datos.getByText('CLI-9999')).toBeInTheDocument();
  });

  it('sin cliente, muestra un guion', async () => {
    const datos = await montar(detalle(undefined, null));
    const fila = datos.getByText('Cliente').closest('div');
    expect(fila).toHaveTextContent('—');
  });
});
