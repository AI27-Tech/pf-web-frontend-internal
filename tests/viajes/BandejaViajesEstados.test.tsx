/*
 * Estados compartidos en la bandeja de viajes: el error no reemplaza la página (encabezado y
 * filtro siguen visibles) y el vacío por filtro ofrece «Limpiar filtro».
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { BandejaViajes } from '@/features/viajes/BandejaViajes';
import { BFF_VIAJES, server } from './mswServer';

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({ sesion: { accessToken: 'token-de-prueba' }, logout: vi.fn() }),
}));
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => vi.fn(),
  Link: ({ children, ...props }: { children: ReactNode }) => <a {...props}>{children}</a>,
}));

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderBandeja() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <BandejaViajes />
    </QueryClientProvider>,
  );
}

async function seleccionarEstado(etiquetaOpcion: string) {
  const trigger = screen.getAllByRole('button').find((b) => b.className.includes('_trigger_'));
  if (!trigger) throw new Error('no se encontró el trigger del select de estado');
  await userEvent.click(trigger);
  await userEvent.click(screen.getByRole('option', { name: etiquetaOpcion }));
}

describe('BandejaViajes · estados compartidos', () => {
  it('con error, el encabezado y el filtro siguen visibles junto al aviso', async () => {
    server.use(http.get(BFF_VIAJES, () => new HttpResponse(null, { status: 500 })));
    renderBandeja();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo cargar el listado de viajes.',
    );
    expect(screen.getByRole('heading', { name: 'Viajes' })).toBeInTheDocument();
    expect(screen.getByText('Estado')).toBeInTheDocument();
  });

  it('un 404 del listado es falla del listado y conserva Reintentar', async () => {
    server.use(http.get(BFF_VIAJES, () => new HttpResponse(null, { status: 404 })));
    renderBandeja();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No se pudo cargar el listado de viajes.',
    );
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(screen.queryByText('Revisa el enlace o vuelve a la lista.')).not.toBeInTheDocument();
  });

  it('vacío por filtro: «Sin resultados» con «Limpiar filtro», que vuelve al listado', async () => {
    server.use(
      http.get(BFF_VIAJES, ({ request }) => {
        const estado = new URL(request.url).searchParams.get('estado');
        const items = estado ? [] : [{ id: 'todos', estado: 'SOLICITADO', origen: 'CDMX' }];
        return HttpResponse.json({ items, cursor_siguiente: null });
      }),
    );
    renderBandeja();
    await screen.findByText('CDMX → —');
    await seleccionarEstado('En recorrido');
    expect(await screen.findByText('Sin resultados')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Limpiar filtro' }));
    await waitFor(() => expect(screen.getByText('CDMX → —')).toBeInTheDocument());
  });

  it('vacío sin filtro sigue siendo «Sin viajes»', async () => {
    server.use(
      http.get(BFF_VIAJES, () => HttpResponse.json({ items: [], cursor_siguiente: null })),
    );
    renderBandeja();
    expect(await screen.findByText('Sin viajes')).toBeInTheDocument();
    expect(screen.queryByText('Sin resultados')).not.toBeInTheDocument();
  });
});
