import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, cleanup, within } from '@testing-library/react';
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

    await waitFor(() => expect(screen.getByTestId('estado-viaje')).toHaveTextContent('Asignado'));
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

    // Texto neutro: el 409 de `operacion` no distingue la causa (BRECHA-CONTRATO).
    expect(
      await screen.findByText(
        'La escolta o el viaje cambiaron. Se actualizó el detalle; revisa la selección.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/otro operador/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Sin unidades disponibles para asignar.')).not.toBeInTheDocument();
  });

  it('un 409 al asignar vuelve a pedir el detalle y el roster', async () => {
    let lecturasDetalle = 0;
    let lecturasRoster = 0;
    server.use(
      http.get(path('/viajes/:id/detalle'), () => {
        lecturasDetalle += 1;
        return HttpResponse.json(detalle());
      }),
      http.get(path('/unidades'), () => {
        lecturasRoster += 1;
        return HttpResponse.json(roster());
      }),
      http.post(path('/viajes/:id/asignacion'), () =>
        HttpResponse.json({ codigo: 'conflicto', mensaje: 'x' }, { status: 409 }),
      ),
    );
    renderDetalle();
    await userEvent.click(await screen.findByRole('button', { name: 'Asignar escolta' }));
    await userEvent.click((await screen.findAllByRole('checkbox'))[1]!);
    await userEvent.click(screen.getAllByRole('button', { name: /Confirmar asignación/i }).at(-1)!);
    await waitFor(() => expect(lecturasDetalle).toBeGreaterThan(1));
    await waitFor(() => expect(lecturasRoster).toBeGreaterThan(1));
  });

  it.each([
    [
      'sin fecha y hora del servicio',
      null,
      'El viaje no tiene fecha y hora del servicio. Complétala antes de asignar la escolta.',
    ],
    [
      'con una unidad que ya no existe',
      '2026-10-22T10:00:00.000Z',
      'Una de las unidades seleccionadas ya no existe en el roster. Se actualizó la lista; revisa la selección.',
    ],
  ])('un 400 %s muestra un texto propio y nunca el mensaje técnico', async (_c, fecha, texto) => {
    const base = detalle();
    server.use(
      http.get(path('/viajes/:id/detalle'), () =>
        HttpResponse.json({ ...base, viaje: { ...base.viaje, fecha_hora_servicio: fecha } }),
      ),
      http.get(path('/unidades'), () => HttpResponse.json(roster())),
      http.post(path('/viajes/:id/asignacion'), () =>
        HttpResponse.json({ codigo: 'validacion', mensaje: 'x' }, { status: 400 }),
      ),
    );
    renderDetalle();
    await userEvent.click(await screen.findByRole('button', { name: 'Asignar escolta' }));
    await userEvent.click((await screen.findAllByRole('checkbox'))[1]!);
    await userEvent.click(screen.getAllByRole('button', { name: /Confirmar asignación/i }).at(-1)!);
    expect(await screen.findByText(texto)).toBeInTheDocument();
    expect(screen.queryByText(/→ 400/)).not.toBeInTheDocument();
  });

  it('el selector muestra el cliente de la unidad y marca el préstamo sin bloquearlo', async () => {
    const base = detalle();
    server.use(
      http.get(path('/viajes/:id/detalle'), () =>
        HttpResponse.json({ ...base, viaje: { ...base.viaje, cliente_id: 'CLI-A' } }),
      ),
      http.get(path('/unidades'), () =>
        HttpResponse.json(
          roster([
            {
              id: 'UN-1',
              vehiculo_id: 'VEH-1',
              custodios_ids: ['CUS-1'],
              tipo: 'moto',
              activa: true,
              cliente_id: 'CLI-A',
            },
            {
              id: 'UN-2',
              vehiculo_id: 'VEH-2',
              custodios_ids: ['CUS-2'],
              tipo: 'moto',
              activa: true,
              cliente_id: 'CLI-B',
            },
          ] as never),
        ),
      ),
    );
    renderDetalle();
    await userEvent.click(await screen.findByRole('button', { name: 'Asignar escolta' }));
    expect(await screen.findByRole('columnheader', { name: 'Cliente de la unidad' })).toBeVisible();
    expect(screen.getAllByText('Préstamo')).toHaveLength(1);
    expect(screen.getByText('CLI-B')).toBeInTheDocument();
    // La unidad prestada se puede seleccionar: la marca no bloquea.
    const casillas = screen.getAllByRole('checkbox');
    await userEvent.click(casillas.at(-1)!);
    expect(screen.getAllByRole('button', { name: /Confirmar asignación/i }).at(-1)).toBeEnabled();
  });
});

describe('Detalle del viaje — datos del servicio', () => {
  it('muestra el cliente (id sin catálogo en caché) y el tipo de servicio', async () => {
    const base = detalle();
    server.use(
      http.get(path('/viajes/:id/detalle'), () =>
        HttpResponse.json({
          ...base,
          viaje: { ...base.viaje, cliente_id: 'CLI-9', tipo_servicio: 'foraneo' },
        }),
      ),
    );
    renderDetalle();
    const datos = await screen.findByLabelText('Datos del servicio');
    expect(within(datos).getByText('Cliente')).toBeInTheDocument();
    expect(within(datos).getByText('CLI-9')).toBeInTheDocument();
    expect(within(datos).getByText('Tipo de servicio')).toBeInTheDocument();
    expect(within(datos).getByText('Foráneo')).toBeInTheDocument();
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
    expect(screen.getByTestId('estado-viaje')).toHaveTextContent('Aprobado');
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
