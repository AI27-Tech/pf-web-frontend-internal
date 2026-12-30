/*
 * Corregir fecha y hora del servicio (M4, decisión del Lead 9) y ETA en RFC3339.
 *
 * Reemplaza a las pruebas de aprobar y rechazar del viaje (E8-T9): con `tracer.45` esas
 * decisiones son de la solicitud y se cubren en M14.
 *
 * Montan `DetalleViaje` con un QueryClientProvider de prueba y MSW contra el bff.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import type { ReactNode } from 'react';
import { DetalleViaje } from '@/features/viajes/detalle/DetalleViaje';
import { ViajeShell } from '@/features/viajes/ViajeShell';
import { API_PREFIX } from '@/lib/constants';
import { desdeHoraDeParedPanel } from '@/lib/fechas';
import { escribirFechaHora } from '../helpers/fechaHora';

const path = (segment: string) => `${API_PREFIX}${segment}`;
const logoutSpy = vi.fn();
const navigateSpy = vi.fn();
let rolActual: string | undefined;

// La posición de la escolta tiene su propia prueba (PosicionesViaje.test.tsx).
vi.mock('@/features/viajes/posiciones/SeccionPosicionesViaje', () => ({
  SeccionPosicionesViaje: () => null,
}));

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({
    sesion: { accessToken: 'token-de-prueba' },
    usuario: rolActual ? { id: 'u-1', rol: rolActual } : null,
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

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  logoutSpy.mockReset();
  navigateSpy.mockReset();
  rolActual = undefined;
});
afterAll(() => server.close());

/** Detalle base de un viaje `APROBADO`. */
function viajeAprobado(fechaHora: string | null) {
  return {
    viaje: {
      id: 'VJ-9',
      estado: 'APROBADO',
      origen: 'Origen de prueba',
      destinos: [{ nombre: 'Destino 1', numero_envio: 'ENV-9' }],
      fecha_hora_servicio: fechaHora,
      creado_en: new Date().toISOString(),
    },
    condiciones_activas: [],
  };
}

function renderDetalle() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return render(
    <ViajeShell id="VJ-9" seccion="detalle">
      <DetalleViaje id="VJ-9" />
    </ViajeShell>,
    { wrapper: Wrapper },
  );
}

describe('corregir fecha y hora del servicio', () => {
  it.each(['jefe_operativo', 'administrador'])('%s completa la fecha y hora', async (rol) => {
    rolActual = rol;
    let recibido: string | undefined;
    server.use(
      http.get(path('/viajes/:id/detalle'), () => HttpResponse.json(viajeAprobado(null))),
      http.patch(path('/viajes/:id/fecha-hora'), async ({ request }) => {
        // Como el bff: exige RFC3339 con zona. El control de fecha y hora da hora local sin zona.
        recibido = ((await request.json()) as { fecha_hora_servicio?: string }).fecha_hora_servicio;
        return HttpResponse.json(viajeAprobado(recibido ?? null));
      }),
    );
    renderDetalle();

    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /Completar fecha y hora/i }));
    const campo = await screen.findByLabelText(/Fecha y hora del servicio/);
    // El contrato exige una fecha posterior al momento de guardar (tracer.48, DEC-152 #14).
    const futura = `${new Date().getFullYear() + 1}-10-21T10:00`;
    await escribirFechaHora(user, campo, futura);
    await user.click(screen.getByRole('button', { name: 'Guardar fecha y hora' }));

    await waitFor(() => expect(recibido).toBe(desdeHoraDeParedPanel(futura)));
  });

  it.each(['monitorista', 'supervisor', 'coordinador'])(
    '%s no ve el botón para corregirla (decisión del Lead 9)',
    async (rol) => {
      rolActual = rol;
      server.use(
        http.get(path('/viajes/:id/detalle'), () => HttpResponse.json(viajeAprobado(null))),
      );
      renderDetalle();

      await screen.findByRole('button', { name: 'Editar ETA' });
      expect(screen.queryByRole('button', { name: /fecha y hora/i })).not.toBeInTheDocument();
    },
  );
});

describe('rechazos del servidor al guardar la fecha y hora', () => {
  it.each([
    [
      400,
      { codigo: 'validacion' },
      'La fecha y hora del servicio debe ser posterior a este momento.',
    ],
    [409, { codigo: 'conflicto' }, 'El viaje ya no admite cambios: está en un estado terminal.'],
  ])('un %i muestra un texto legible y nunca el mensaje técnico', async (status, cuerpo, texto) => {
    rolActual = 'jefe_operativo';
    server.use(
      http.get(path('/viajes/:id/detalle'), () => HttpResponse.json(viajeAprobado(null))),
      http.patch(path('/viajes/:id/fecha-hora'), () => HttpResponse.json(cuerpo, { status })),
    );
    renderDetalle();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /Completar fecha y hora/i }));
    const campo = await screen.findByLabelText(/Fecha y hora del servicio/);
    await escribirFechaHora(user, campo, `${new Date().getFullYear() + 1}-10-21T10:00`);
    await user.click(screen.getByRole('button', { name: 'Guardar fecha y hora' }));
    expect(await screen.findByText(texto)).toBeInTheDocument();
    expect(screen.queryByText(/PATCH|→ \d{3}/)).not.toBeInTheDocument();
  });
});

describe('ETA: el valor del input local viaja en RFC3339', () => {
  it('Editar ETA manda la hora con zona, como la exige el bff', async () => {
    rolActual = 'monitorista';
    let recibido: string | undefined;
    server.use(
      http.get(path('/viajes/:id/detalle'), () => HttpResponse.json(viajeAprobado(null))),
      http.patch(path('/viajes/:id/eta'), async ({ request }) => {
        recibido = ((await request.json()) as { eta_estimado?: string }).eta_estimado;
        return HttpResponse.json(viajeAprobado(null).viaje);
      }),
    );
    renderDetalle();

    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Editar ETA' }));
    await escribirFechaHora(user, await screen.findByLabelText(/ETA estimado/), '2026-10-21T18:30');
    await user.click(screen.getByRole('button', { name: 'Guardar ETA' }));

    await waitFor(() => expect(recibido).toBe(desdeHoraDeParedPanel('2026-10-21T18:30')));
  });
});

describe('formato de fecha y hora del detalle (DEC-156 #6-#7)', () => {
  it('muestra la fecha del servicio y el ETA en America/Mexico_City, 24 h', async () => {
    rolActual = 'jefe_operativo';
    const base = viajeAprobado('2026-12-03T21:25:22Z');
    server.use(
      http.get(path('/viajes/:id/detalle'), () =>
        HttpResponse.json({
          ...base,
          viaje: { ...base.viaje, eta_estimado: '2026-12-04T02:05:00Z' },
        }),
      ),
    );
    renderDetalle();

    expect(await screen.findByText('3 dic 2026, 15:25')).toBeInTheDocument();
    expect(screen.getByText('3 dic 2026, 20:05')).toBeInTheDocument();
  });
});
