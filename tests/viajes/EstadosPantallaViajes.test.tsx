/*
 * Los estados de la ficha técnica salen de los componentes compartidos: el error del servidor
 * ofrece Reintentar, el 404 no, y el 403 dice la falta de permiso con una salida.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import type { ReactNode } from 'react';
import { FichaTecnicaViaje } from '@/features/viajes/ficha/FichaTecnicaViaje';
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
