import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { act, type ReactNode } from 'react';
import { Rol } from '@ai27-tech/contracts/roles';

import { DetalleViaje } from '@/features/viajes/detalle/DetalleViaje';
import { avisoCanalCaido, textoCanalCaido } from '@/features/viajes/detalle/canalSenal';
import { ViajeShell } from '@/features/viajes/ViajeShell';
import { API_PREFIX } from '@/lib/constants';
import { formatearHora } from '@/lib/fechas';
import {
  CANAL_CAIDO_DESDE,
  canalAusente,
  canalCaidoConDesde,
  canalCaidoSinDesde,
  canalEstadoDesconocido,
  canalNormal,
} from '@/mocks/canalSenal';

const path = (segment: string) => `${API_PREFIX}${segment}`;
const server = setupServer();
let currentRole: Rol = Rol.JefeOperativo;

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
  currentRole = Rol.JefeOperativo;
  server.resetHandlers();
  vi.useRealTimers();
});
afterAll(() => server.close());

const HORA_ESPERADA = formatearHora(CANAL_CAIDO_DESDE);

function detalle(canal: unknown, estado = 'EN_TRANSITO') {
  return {
    viaje: {
      id: 'VJ-15',
      estado,
      origen: 'Origen de prueba',
      destinos: [{ nombre: 'Destino de prueba', numero_envio: 'ENV-15' }],
      fecha_hora_servicio: '2026-12-17T10:00:00.000Z',
      creado_en: '2026-12-17T08:00:00.000Z',
    },
    condiciones_activas: [],
    ...(canal !== undefined && { canal }),
  };
}

function renderDetail() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return render(
    <ViajeShell id="VJ-15" seccion="detalle">
      <DetalleViaje id="VJ-15" />
    </ViajeShell>,
    { wrapper: Wrapper },
  );
}

async function avanzar(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

const servirDetalle = (canal: unknown) =>
  server.use(http.get(path('/viajes/:id/detalle'), () => HttpResponse.json(detalle(canal))));

describe('E2-T15 · avisoCanalCaido', () => {
  it('solo `caido` produce aviso', () => {
    expect(avisoCanalCaido(canalNormal)).toBeNull();
    expect(avisoCanalCaido(canalAusente)).toBeNull();
    expect(avisoCanalCaido(canalEstadoDesconocido)).toBeNull();
    expect(avisoCanalCaido(canalCaidoConDesde)).toEqual({ hora: HORA_ESPERADA });
    expect(avisoCanalCaido(canalCaidoSinDesde)).toEqual({ hora: null });
  });

  it('el texto lleva la hora o queda sin ella', () => {
    expect(textoCanalCaido({ hora: '14:30' })).toBe('Sin conexión con el proveedor desde 14:30');
    expect(textoCanalCaido({ hora: null })).toBe('Sin conexión con el proveedor');
  });

  it('la hora se muestra en America/Mexico_City', () => {
    // 20:30 UTC es 14:30 en la Ciudad de México (UTC-6, sin horario de verano en diciembre).
    expect(HORA_ESPERADA).toBe('14:30');
  });
});

describe('E2-T15 · aviso «Sin conexión con el proveedor» en el detalle', () => {
  it('con canal caído y `desde` muestra el texto con la hora', async () => {
    servirDetalle(canalCaidoConDesde);

    renderDetail();

    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent(`Sin conexión con el proveedor desde ${HORA_ESPERADA}`);
  });

  it('con canal caído sin `desde` muestra el aviso sin hora', async () => {
    servirDetalle(canalCaidoSinDesde);

    renderDetail();

    const aviso = await screen.findByRole('alert');
    expect(aviso).toHaveTextContent('Sin conexión con el proveedor');
    expect(aviso).not.toHaveTextContent('desde');
  });

  it('el aviso no tiene botón para cerrarlo', async () => {
    servirDetalle(canalCaidoConDesde);

    renderDetail();

    const aviso = await screen.findByRole('alert');
    expect(aviso.querySelector('button')).toBeNull();
  });

  it.each([
    ['normal', canalNormal],
    ['ausente', canalAusente],
    ['de estado desconocido', canalEstadoDesconocido],
  ])('con canal %s no muestra aviso', async (_nombre, canal) => {
    servirDetalle(canal);

    renderDetail();

    expect(await screen.findByText('Sin incidencias')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText(/Sin conexión con el proveedor/)).not.toBeInTheDocument();
  });

  it('una respuesta de transición sin `canal` no borra el aviso', async () => {
    const user = userEvent.setup();
    currentRole = Rol.Monitorista;
    let lecturas = 0;
    let liberarRelectura: () => void = () => undefined;
    const relecturaPendiente = new Promise<void>((resolve) => {
      liberarRelectura = resolve;
    });
    server.use(
      http.get(path('/viajes/:id/detalle'), async () => {
        lecturas += 1;
        if (lecturas === 1) return HttpResponse.json(detalle(canalCaidoConDesde));
        // La relectura tras la transición ya viene sana, pero se retiene a propósito.
        await relecturaPendiente;
        return HttpResponse.json(detalle(canalNormal, 'EN_DESTINO'));
      }),
      http.get(path('/panel/viajes/:id/emergencias'), () => HttpResponse.json({ items: [] })),
      // La respuesta de la transición no trae `canal`.
      http.post(path('/viajes/:id/transiciones'), () =>
        HttpResponse.json(detalle(undefined, 'EN_DESTINO')),
      ),
    );

    renderDetail();
    await screen.findByText(/Sin conexión con el proveedor desde/);

    await user.click(await screen.findByRole('button', { name: /Avanzar a/ }));
    await waitFor(() => expect(lecturas).toBe(2));

    // La transición ya respondió; la relectura sigue en vuelo: el aviso se conserva.
    expect(screen.getByText(/Sin conexión con el proveedor desde/)).toBeInTheDocument();

    // La siguiente lectura del detalle sí lo retira.
    liberarRelectura();
    await waitFor(() =>
      expect(screen.queryByText(/Sin conexión con el proveedor/)).not.toBeInTheDocument(),
    );
  });

  it('retira el aviso cuando el detalle deja de traer `caido` en el refresco', async () => {
    vi.useFakeTimers();
    let canal: unknown = canalCaidoConDesde;
    server.use(http.get(path('/viajes/:id/detalle'), () => HttpResponse.json(detalle(canal))));

    renderDetail();
    await avanzar(0);
    expect(screen.getByText(/Sin conexión con el proveedor desde/)).toBeInTheDocument();

    canal = canalNormal;
    await avanzar(15_000);
    await avanzar(100);
    expect(screen.queryByText(/Sin conexión con el proveedor/)).not.toBeInTheDocument();
  });
});
