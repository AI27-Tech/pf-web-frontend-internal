import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import type { ReactNode } from 'react';

import { DetalleViaje } from '@/features/viajes/detalle/DetalleViaje';
import { ViajeShell } from '@/features/viajes/ViajeShell';
import { restablecerCorte } from '@/lib/api/sessionCut';
import { API_PREFIX } from '@/lib/constants';

const path = (segment: string) => `${API_PREFIX}${segment}`;
const server = setupServer();
const logoutSpy = vi.fn();
const navigateSpy = vi.fn();

// La posición de la escolta tiene su propia prueba (PosicionesViaje.test.tsx).
vi.mock('@/features/viajes/posiciones/SeccionPosicionesViaje', () => ({
  SeccionPosicionesViaje: () => null,
}));

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({
    sesion: { accessToken: 'token-de-prueba' },
    usuario: { id: 'u-1', rol: 'jefe_operativo' },
    logout: logoutSpy,
  }),
}));
vi.mock('@tanstack/react-router', async () => {
  const { createElement } = await import('react');
  return {
    useNavigate: () => navigateSpy,
    Link: ({ to, children }: { to: string; children?: unknown }) =>
      createElement('a', { href: to }, children as never),
  };
});

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  logoutSpy.mockReset();
  navigateSpy.mockReset();
  restablecerCorte();
});
afterAll(() => server.close());

function detalle(estado = 'APROBADO') {
  return {
    viaje: {
      id: 'VJ-10',
      estado,
      origen: 'Origen de prueba',
      destinos: [{ nombre: 'Destino de prueba', numero_envio: 'ENV-10' }],
      fecha_hora_servicio: '2026-10-22T10:00:00.000Z',
      creado_en: '2026-10-22T08:00:00.000Z',
    },
    condiciones_activas: [],
  };
}

function roster(
  items = [
    { id: 'UN-1', vehiculo_id: 'VEH-1', custodios_ids: ['CUS-1'], tipo: 'moto', activa: true },
  ],
) {
  return { items, cursor_siguiente: null };
}

function renderDetalle() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return render(
    <ViajeShell id="VJ-10" seccion="detalle">
      <DetalleViaje id="VJ-10" />
    </ViajeShell>,
    { wrapper: Wrapper },
  );
}

describe('Asignación de escolta', () => {
  it('solo ofrece Asignar escolta cuando el viaje está APROBADO', async () => {
    server.use(
      http.get(path('/viajes/:id/detalle'), ({ params }) =>
        HttpResponse.json(detalle(params.id === 'VJ-10' ? 'APROBADO' : 'SOLICITADO')),
      ),
    );
    renderDetalle();
    expect(await screen.findByRole('button', { name: 'Asignar escolta' })).toBeInTheDocument();

    cleanup();
    cleanup();
    server.resetHandlers();
    server.use(
      http.get(path('/viajes/:id/detalle'), () => HttpResponse.json(detalle('SOLICITADO'))),
    );
    // La derivación se cubre en una segunda instancia para no escribir una lista local.
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <ViajeShell id="VJ-10" seccion="detalle">
          <DetalleViaje id="VJ-10" />
        </ViajeShell>
      </QueryClientProvider>,
    );
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Asignar escolta' })).not.toBeInTheDocument(),
    );
  });

  it('asigna una unidad activa y refleja ASIGNADO', async () => {
    let estado = 'APROBADO';
    server.use(
      http.get(path('/viajes/:id/detalle'), () => HttpResponse.json(detalle(estado))),
      http.get(path('/unidades'), () => HttpResponse.json(roster())),
      http.post(path('/viajes/:id/asignacion'), async ({ request }) => {
        const body = (await request.json()) as { unidades_ids?: string[] };
        if (body.unidades_ids?.length) {
          estado = 'ASIGNADO';
          return HttpResponse.json({ viaje_id: 'VJ-10', unidades: [] });
        }
        return HttpResponse.json({ mensaje: 'vacía' }, { status: 400 });
      }),
    );
    renderDetalle();

    await userEvent.click(await screen.findByRole('button', { name: 'Asignar escolta' }));
    const checkboxes = await screen.findAllByRole('checkbox');
    await userEvent.click(checkboxes[1]!);
    await userEvent.click(screen.getByRole('button', { name: /Confirmar asignación/i }));

    await waitFor(() => expect(screen.getByText('ASIGNADO')).toBeInTheDocument());
    expect(screen.getByText('Escolta asignada correctamente')).toBeInTheDocument();
  });

  it('no ofrece unidades inactivas: un roster solo-inactivas se ve como sin disponibles', async () => {
    server.use(
      http.get(path('/viajes/:id/detalle'), () => HttpResponse.json(detalle())),
      http.get(path('/unidades'), () =>
        HttpResponse.json(
          roster([
            {
              id: 'UN-9',
              vehiculo_id: 'VEH-9',
              custodios_ids: ['CUS-9'],
              tipo: 'moto',
              activa: false,
            },
          ]),
        ),
      ),
    );
    renderDetalle();
    await userEvent.click(await screen.findByRole('button', { name: 'Asignar escolta' }));

    // La unidad inactiva no se muestra; el roster se lee como vacío.
    expect(await screen.findByText('Sin unidades disponibles para asignar.')).toBeInTheDocument();
    expect(screen.queryByText('VEH-9')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Confirmar asignación/i })).toBeDisabled();
  });

  it('distingue roster vacío de una carrera 409', async () => {
    server.use(
      http.get(path('/viajes/:id/detalle'), () => HttpResponse.json(detalle())),
      http.get(path('/unidades'), () => HttpResponse.json(roster([]))),
    );
    renderDetalle();
    await userEvent.click(await screen.findByRole('button', { name: 'Asignar escolta' }));
    expect(await screen.findByText('Sin unidades disponibles para asignar.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Confirmar asignación/i })).toBeDisabled();

    cleanup();
    server.resetHandlers();
    server.use(
      http.get(path('/viajes/:id/detalle'), () => HttpResponse.json(detalle())),
      http.get(path('/unidades'), () => HttpResponse.json(roster())),
      http.post(path('/viajes/:id/asignacion'), () =>
        HttpResponse.json({ error: { codigo: 'recurso_no_disponible' } }, { status: 409 }),
      ),
    );
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <ViajeShell id="VJ-10" seccion="detalle">
          <DetalleViaje id="VJ-10" />
        </ViajeShell>
      </QueryClientProvider>,
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Asignar escolta' }));
    await userEvent.click((await screen.findAllByRole('checkbox'))[1]!);
    await userEvent.click(screen.getAllByRole('button', { name: /Confirmar asignación/i }).at(-1)!);

    expect(await screen.findByText(/otro operador reservó una unidad/i)).toBeInTheDocument();
    expect(screen.queryByText('Sin unidades disponibles para asignar.')).not.toBeInTheDocument();
  });
});

describe('Detalle del viaje — un 403 no cierra la sesión', () => {
  const prohibido = () => HttpResponse.json({ codigo: 'prohibido' }, { status: 403 });

  it('un 403 en el detalle muestra el aviso de permiso sin logout ni /login', async () => {
    server.use(http.get(path('/viajes/:id/detalle'), prohibido));
    renderDetalle();

    expect(
      await screen.findByText('No tienes permiso para ver el detalle de este viaje.'),
    ).toBeInTheDocument();
    expect(logoutSpy).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('un 403 al leer el roster avisa en el formulario y deja el detalle a la vista', async () => {
    server.use(
      http.get(path('/viajes/:id/detalle'), () => HttpResponse.json(detalle())),
      http.get(path('/unidades'), prohibido),
    );
    renderDetalle();

    await userEvent.click(await screen.findByRole('button', { name: 'Asignar escolta' }));
    expect(
      await screen.findByText('No tienes permiso para consultar el roster de unidades.'),
    ).toBeInTheDocument();
    expect(screen.getByText('APROBADO')).toBeInTheDocument();
    expect(logoutSpy).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('un 403 al asignar dice que falta permiso y conserva la sesión', async () => {
    server.use(
      http.get(path('/viajes/:id/detalle'), () => HttpResponse.json(detalle())),
      http.get(path('/unidades'), () => HttpResponse.json(roster())),
      http.post(path('/viajes/:id/asignacion'), prohibido),
    );
    renderDetalle();

    await userEvent.click(await screen.findByRole('button', { name: 'Asignar escolta' }));
    const checkboxes = await screen.findAllByRole('checkbox');
    await userEvent.click(checkboxes[1]!);
    await userEvent.click(screen.getByRole('button', { name: /Confirmar asignación/i }));

    expect(
      await screen.findAllByText('No tienes permiso para asignar la escolta de este viaje.'),
    ).not.toHaveLength(0);
    expect(logoutSpy).not.toHaveBeenCalled();
    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('un 401 sigue cerrando la sesión y lleva a /login', async () => {
    server.use(
      http.get(path('/viajes/:id/detalle'), () => new HttpResponse(null, { status: 401 })),
    );
    renderDetalle();

    await waitFor(() => expect(logoutSpy).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(navigateSpy).toHaveBeenCalledWith(expect.objectContaining({ to: '/login' })),
    );
  });
});
