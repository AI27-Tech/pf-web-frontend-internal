/**
 * Integración del dashboard de monitoreo con MSW (E8-T17, Bloque B, tarea 21).
 * `onUnhandledRequest: 'error'`: cualquier llamada no prevista falla la prueba.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import type { ReactNode } from 'react';

import { DashboardMonitoreo } from '@/features/monitoreo/dashboard/DashboardMonitoreo';
import { API_PREFIX } from '@/lib/constants';

const sesionFalsa = vi.hoisted(() => ({ rol: 'monitorista' as string }));

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({
    sesion: { accessToken: 'token-de-prueba', usuario: { id: 'u-1', rol: sesionFalsa.rol } },
    usuario: { rol: sesionFalsa.rol },
  }),
}));

// El enlace «Ver todos los viajes» usa el router. Aquí solo se verifica el texto.
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, className }: { children: ReactNode; to: string; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}));

const path = (segment: string) => `${API_PREFIX}${segment}`;
const server = setupServer();
const solicitudes: string[] = [];

const FILAS = [
  {
    viaje_id: 'VJ-A',
    cliente_id: 'CLI-1',
    estado: 'ASIGNADO',
    creado_en: '2026-11-04T06:00:00.000Z',
  },
  {
    viaje_id: 'VJ-B',
    cliente_id: 'CLI-2',
    estado: 'EN_EMBARQUE',
    creado_en: '2026-11-04T07:00:00.000Z',
  },
  {
    viaje_id: 'VJ-C',
    cliente_id: 'CLI-1',
    estado: 'ASIGNADO',
    creado_en: '2026-11-03T18:00:00.000Z',
  },
];
const SOLO_UN_CLIENTE = FILAS.map((fila) => ({ ...fila, cliente_id: 'CLI-1' }));

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  sesionFalsa.rol = 'monitorista';
  solicitudes.length = 0;
  server.use(
    http.get(path('/clientes'), () =>
      HttpResponse.json({
        items: [
          { id: 'CLI-1', nombre: 'Aceros del Norte', activo: true },
          { id: 'CLI-2', nombre: 'Bebidas del Sur', activo: true },
        ],
        cursor_siguiente: null,
      }),
    ),
    http.get(path('/reportes/viajes'), ({ request }) => {
      solicitudes.push(new URL(request.url).search);
      return HttpResponse.json({
        filas: FILAS,
        total: FILAS.length,
        proyeccion_al: '2026-11-04T10:00:00.000Z',
        stale: false,
      });
    }),
  );
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderDashboard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return render(<DashboardMonitoreo />, { wrapper: Wrapper });
}

/** Trigger del Select de la barra de filtros con la etiqueta dada, por orden en la barra. */
function triggerFiltro(indice: number): HTMLElement {
  const triggers = screen.getAllByRole('button').filter((b) => b.className.includes('_trigger_'));
  const trigger = triggers[indice];
  if (!trigger) throw new Error(`no se encontró el filtro ${indice}`);
  return trigger;
}

describe('DashboardMonitoreo · acceso por rol', () => {
  it('un rol sin monitoreo ve el título y el mensaje, sin consultar el reporte', async () => {
    sesionFalsa.rol = 'jefe_operativo';
    renderDashboard();

    expect(
      await screen.findByRole('heading', { name: 'Dashboard de Monitoreo', level: 1 }),
    ).toBeInTheDocument();
    expect(screen.getByText('Sin permiso')).toBeInTheDocument();
    expect(solicitudes).toEqual([]);
  });
});

// TODO(rediseño): KPIs, filtros y tabla desconectados; se reactivan al volver a conectarlos.
describe.skip('DashboardMonitoreo · vista en curso', () => {
  it('pide solo reporteViajes en_curso=true y muestra las KPI de tránsito y aprobados', async () => {
    renderDashboard();

    expect(await screen.findByRole('table', { name: 'Viajes del reporte' })).toBeInTheDocument();
    const kpis = screen.getByRole('group', { name: 'Indicadores de viajes en curso' });
    expect(within(kpis).getByText('Viajes en tránsito')).toBeInTheDocument();
    expect(within(kpis).getByText('Viajes aprobados')).toBeInTheDocument();

    expect(solicitudes).toEqual(['?en_curso=true']);
  });

  it('el filtro de estado deja solo los viajes de ese estado', async () => {
    renderDashboard();
    await screen.findByRole('table', { name: 'Viajes del reporte' });
    const user = userEvent.setup();

    await user.click(triggerFiltro(0));
    await user.click(screen.getByRole('option', { name: 'Asignado' }));

    const tabla = screen.getByRole('table', { name: 'Viajes del reporte' });
    expect(within(tabla).getByText('VJ-A')).toBeInTheDocument();
    expect(within(tabla).getByText('VJ-C')).toBeInTheDocument();
    expect(within(tabla).queryByText('VJ-B')).not.toBeInTheDocument();
  });

  it('el filtro de estado solo ofrece estados no terminales y alcanzables en V1', async () => {
    renderDashboard();
    await screen.findByRole('table', { name: 'Viajes del reporte' });
    const user = userEvent.setup();

    await user.click(triggerFiltro(0));
    expect(screen.getByRole('option', { name: 'En recorrido' })).toBeInTheDocument();
    for (const estado of ['CERRADO', 'CANCELADO_POR_CLIENTE', 'PATRULLA_EN_CAMINO']) {
      expect(screen.queryByRole('button', { name: estado })).not.toBeInTheDocument();
    }
  });

  it('la fecha se rotula como creación: en curso ningún viaje tiene cierre', async () => {
    renderDashboard();
    await screen.findByRole('table', { name: 'Viajes del reporte' });
    // «Creado» es a la vez el filtro y la columna de la tabla; el rótulo de cierre no aparece.
    expect(screen.getAllByText('Creado').length).toBeGreaterThan(1);
    expect(screen.queryByText('Creado o cerrado')).not.toBeInTheDocument();
  });
});

// TODO(rediseño): KPIs, filtros y tabla desconectados; se reactivan al volver a conectarlos.
describe.skip('DashboardMonitoreo · una sola vista', () => {
  it('no ofrece selector de vista ni pestañas, y no consulta reporteEstados', async () => {
    renderDashboard();
    await screen.findByRole('table', { name: 'Viajes del reporte' });
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Vista del dashboard' })).not.toBeInTheDocument();
    expect(screen.queryByText('Últimos 7 días')).not.toBeInTheDocument();
    expect(screen.queryByText('Cambios de estado')).not.toBeInTheDocument();
    // onUnhandledRequest: 'error': un GET /reportes/estados fallaría la prueba.
    expect(solicitudes).toEqual(['?en_curso=true']);
  });

  it('la tabla muestra el cliente (nombre) y no la columna Cerrado', async () => {
    renderDashboard();
    const tabla = await screen.findByRole('table', { name: 'Viajes del reporte' });
    expect(within(tabla).getByRole('columnheader', { name: 'Cliente' })).toBeInTheDocument();
    expect(within(tabla).queryByRole('columnheader', { name: 'Cerrado' })).not.toBeInTheDocument();
    expect(await within(tabla).findAllByText('Aceros del Norte')).toHaveLength(2);
    expect(within(tabla).getByText('Bebidas del Sur')).toBeInTheDocument();
  });

  it('con viajes de dos clientes ofrece el filtro de cliente y filtra por él', async () => {
    renderDashboard();
    await screen.findByRole('table', { name: 'Viajes del reporte' });
    const user = userEvent.setup();
    // El cliente es el único filtro con búsqueda ("searchable"): un combobox y no un botón.
    await user.click(await screen.findByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: 'Bebidas del Sur' }));
    const tabla = screen.getByRole('table', { name: 'Viajes del reporte' });
    expect(within(tabla).getByText('VJ-B')).toBeInTheDocument();
    expect(within(tabla).queryByText('VJ-A')).not.toBeInTheDocument();
    expect(within(tabla).queryByText('VJ-C')).not.toBeInTheDocument();
  });

  it('con viajes de un solo cliente no ofrece el filtro de cliente', async () => {
    server.use(
      http.get(path('/reportes/viajes'), () =>
        HttpResponse.json({
          filas: SOLO_UN_CLIENTE,
          total: SOLO_UN_CLIENTE.length,
          proyeccion_al: '2026-11-04T10:00:00.000Z',
          stale: false,
        }),
      ),
    );
    renderDashboard();
    await screen.findByRole('table', { name: 'Viajes del reporte' });
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    // Solo quedan Estado y Creado.
    expect(
      screen.getAllByRole('button').filter((b) => b.className.includes('_trigger_')),
    ).toHaveLength(2);
  });
});

// TODO(rediseño): KPIs, filtros y tabla desconectados; se reactivan al volver a conectarlos.
describe.skip('DashboardMonitoreo · enlace a la bandeja', () => {
  it('«Ver todos los viajes» es un hipervínculo a /viajes con aspecto de enlace', async () => {
    renderDashboard();
    await screen.findByRole('table', { name: 'Viajes del reporte' });
    const enlace = screen.getByRole('link', { name: 'Ver todos los viajes' });
    expect(enlace).toHaveAttribute('href', '/viajes');
    // El reinicio de estilos de Tailwind deja los enlaces como texto: color primario y subrayado.
    expect(enlace).toHaveClass('text-primary', 'underline');
  });
});

// TODO(rediseño): KPIs, filtros y tabla desconectados; se reactivan al volver a conectarlos.
describe.skip('DashboardMonitoreo · estados de la vista', () => {
  it('sin viajes muestra el mensaje de vacío', async () => {
    server.use(
      http.get(path('/reportes/viajes'), () =>
        HttpResponse.json({ filas: [], total: 0, proyeccion_al: null }),
      ),
      http.get(path('/sesion/alcance'), () =>
        HttpResponse.json({ clientes_efectivos_ids: ['CLI-1'] }),
      ),
    );
    renderDashboard();

    expect(await screen.findByText('Sin viajes para mostrar.')).toBeInTheDocument();
  });

  it('sin clientes asignados lo dice en lugar de "sin viajes" (DEC-149 #24)', async () => {
    server.use(
      http.get(path('/reportes/viajes'), () =>
        HttpResponse.json({ filas: [], total: 0, proyeccion_al: null }),
      ),
      http.get(path('/sesion/alcance'), () => HttpResponse.json({ clientes_efectivos_ids: [] })),
    );
    renderDashboard();

    expect(await screen.findByText('Sin clientes asignados')).toBeInTheDocument();
    expect(screen.queryByText('Sin viajes para mostrar.')).not.toBeInTheDocument();
  });

  it('el administrador, sin alcance propio, no pide su alcance', async () => {
    sesionFalsa.rol = 'administrador';
    server.use(
      http.get(path('/reportes/viajes'), () =>
        HttpResponse.json({ filas: [], total: 0, proyeccion_al: null }),
      ),
    );
    // `onUnhandledRequest: 'error'`: un GET /sesion/alcance fallaría la prueba.
    renderDashboard();

    expect(await screen.findByText('Sin viajes para mostrar.')).toBeInTheDocument();
  });

  it('un reporte atrasado se muestra atrasado (DEC-033)', async () => {
    server.use(
      http.get(path('/reportes/viajes'), () =>
        HttpResponse.json({
          filas: FILAS,
          total: FILAS.length,
          proyeccion_al: '2026-11-04T10:00:00.000Z',
          stale: true,
        }),
      ),
    );
    renderDashboard();

    const frescura = await screen.findByLabelText('Frescura del reporte');
    expect(within(frescura).getByText('Datos atrasados')).toBeInTheDocument();
    expect(within(frescura).getByText(/Proyección al/)).toBeInTheDocument();
  });

  it('error muestra mensaje y reintento que recupera la vista', async () => {
    let intento = 0;
    server.use(
      http.get(path('/reportes/viajes'), () => {
        intento += 1;
        return intento === 1
          ? HttpResponse.json({ mensaje: 'falla' }, { status: 500 })
          : HttpResponse.json({ filas: FILAS, total: FILAS.length, proyeccion_al: null });
      }),
    );
    renderDashboard();

    expect(await screen.findByText('No se pudo cargar el dashboard.')).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('table', { name: 'Viajes del reporte' })).toBeInTheDocument();
    expect(intento).toBe(2);
  });

  it('403 muestra autorización insuficiente y no muestra datos', async () => {
    server.use(
      http.get(path('/reportes/viajes'), () =>
        HttpResponse.json({ mensaje: 'prohibido' }, { status: 403 }),
      ),
    );
    renderDashboard();

    expect(
      await screen.findByText('No tienes autorización para ver este reporte.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('table', { name: 'Viajes del reporte' })).not.toBeInTheDocument();
  });
});
