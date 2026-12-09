/*
 * Enlace de vehículos de Motive en /catalogos (E2-T12, DEC-163, E5-HU-039). Corre contra los
 * handlers MSW de `src/mocks/roster.ts` y `src/mocks/enlacesMotive.ts`.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import type { ReactNode } from 'react';
import { Rol } from '@ai27-tech/contracts/roles';
import { Catalogos } from '@/features/catalogos/Catalogos';
import {
  MENSAJE_CONFLICTO,
  MENSAJE_SIN_ENLACE_VIGENTE,
} from '@/features/catalogos/enlaceMotive/mensajes';
import { API_PREFIX } from '@/lib/constants';
import { mockAccessToken } from '@/mocks/data';
import { handlersEnlacesMotive, reiniciarEnlacesMotiveMock } from '@/mocks/enlacesMotive';
import { handlersRoster, reiniciarRosterMock } from '@/mocks/roster';

const ruta = (segmento: string) => `*${API_PREFIX}${segmento}`;
const server = setupServer(...handlersRoster, ...handlersEnlacesMotive);

let rolActual: Rol = Rol.JefeOperativo;
const peticiones: string[] = [];
const cuerpos: { ruta: string; cuerpo: unknown }[] = [];

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({
    sesion: { accessToken: mockAccessToken(rolActual) },
    usuario: { id: 'u1', rol: rolActual, audiencia: 'Interno' },
    logout: vi.fn(),
  }),
}));

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
  server.events.on('request:start', async ({ request }) => {
    const { pathname } = new URL(request.url);
    peticiones.push(`${request.method} ${pathname}`);
    if (request.method === 'POST' || request.method === 'PUT') {
      cuerpos.push({ ruta: `${request.method} ${pathname}`, cuerpo: await request.clone().json() });
    }
  });
});
afterEach(() => {
  server.resetHandlers();
  reiniciarRosterMock();
  reiniciarEnlacesMotiveMock();
  rolActual = Rol.JefeOperativo;
  peticiones.length = 0;
  cuerpos.length = 0;
});
afterAll(() => server.close());

function renderCatalogos() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return render(<Catalogos />, { wrapper: Wrapper });
}

/** Números de la columna «Número» de la tabla «sin enlazar», en el orden en que se ven. */
async function numerosSinEnlazar(): Promise<string[]> {
  const tabla = await screen.findByRole('table', { name: 'Vehículos de Motive sin enlazar' });
  await within(tabla).findByText('MTV-1001');
  return within(tabla)
    .getAllByRole('row')
    .slice(1)
    .map((fila) => within(fila).getAllByRole('cell')[0]?.textContent ?? '');
}

async function filaSinEnlazar(vehicleId: string) {
  const tabla = await screen.findByRole('table', { name: 'Vehículos de Motive sin enlazar' });
  const celda = await within(tabla).findByText(vehicleId);
  return celda.closest('tr') as HTMLElement;
}

async function abrirDialogo(etiquetaVehiculo: string) {
  await userEvent.click(
    await screen.findByRole('button', { name: `Vehículo en Motive de ${etiquetaVehiculo}` }),
  );
  return screen.findByRole('dialog');
}

async function elegirEnSelector(contenedor: HTMLElement, opcion: RegExp) {
  await userEvent.click(within(contenedor).getByRole('combobox'));
  await userEvent.click(await screen.findByRole('option', { name: opcion }));
}

describe('Enlace de Motive — acceso por rol (R1)', () => {
  it('el jefe operativo ve «Ver enlace» y el contador, sin «Editar» ni alta', async () => {
    renderCatalogos();
    expect(await screen.findByText('P-101')).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: /^Vehículo en Motive de / }).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /^Editar/ })).toBeNull();
    expect(await screen.findByText('4 sin enlazar')).toBeInTheDocument();
  });

  it('el coordinador ve «Ver enlace» y también «Editar»', async () => {
    rolActual = Rol.Coordinador;
    renderCatalogos();
    expect(await screen.findByText('P-101')).toBeInTheDocument();
    expect(
      screen.getAllByRole('button', { name: /^Vehículo en Motive de / }).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /^Editar/ }).length).toBeGreaterThan(0);
  });

  it('el monitorista no llega a la sección ni se piden datos de Motive', async () => {
    rolActual = Rol.Monitorista;
    renderCatalogos();
    expect(await screen.findByText('Sin permiso')).toBeInTheDocument();
    expect(screen.queryByText(/sin enlazar/)).toBeNull();
    expect(peticiones).toEqual([]);
  });
});

describe('Enlace de Motive — lista «sin enlazar» (R7, R11)', () => {
  it('ordena por number con los vacíos al final y no separa B2710', async () => {
    renderCatalogos();
    expect(await numerosSinEnlazar()).toEqual(['B2474', 'B2475', 'B2710', 'Sin número']);
  });

  it('confirma la sugerencia única con el cuerpo mínimo y quita la fila', async () => {
    renderCatalogos();
    const fila = await filaSinEnlazar('MTV-1001');
    expect(within(fila).getByText('B2474 ↔ B2474')).toBeInTheDocument();
    await userEvent.click(
      within(fila).getByRole('button', { name: 'Confirmar enlace de B2474 con B2474' }),
    );
    await waitFor(() => expect(screen.queryByText('MTV-1001')).toBeNull());
    expect(cuerpos).toContainEqual({
      ruta: 'POST /api/v1/vehiculos/VEH-2013/enlace-motive',
      cuerpo: { vehicle_id: 'MTV-1001' },
    });
    expect(await screen.findByText('3 sin enlazar')).toBeInTheDocument();
  });

  it('con varias sugerencias exige elegir, sin preselección, y distingue por placas', async () => {
    renderCatalogos();
    const fila = await filaSinEnlazar('MTV-1003');
    const radios = within(fila).getAllByRole('radio');
    expect(radios).toHaveLength(2);
    expect(radios.every((r) => !(r as HTMLInputElement).checked)).toBe(true);
    expect(within(fila).getByText('B2475 · MTV-2475')).toBeInTheDocument();
    expect(within(fila).getByText('B2475 · MTV-5475')).toBeInTheDocument();
    const confirmar = within(fila).getByRole('button', { name: 'Confirmar enlace de B2475' });
    expect(confirmar).toBeDisabled();
    await userEvent.click(within(fila).getByLabelText('B2475 · MTV-5475'));
    await userEvent.click(confirmar);
    await waitFor(() => expect(screen.queryByText('MTV-1003')).toBeNull());
    expect(cuerpos).toContainEqual({
      ruta: 'POST /api/v1/vehiculos/VEH-2015/enlace-motive',
      cuerpo: { vehicle_id: 'MTV-1003' },
    });
  });

  it('sin sugerencias ofrece elegir vehículo, sin alerta, y nada se enlaza solo', async () => {
    renderCatalogos();
    const fila = await filaSinEnlazar('MTV-1002');
    const enlazar = within(fila).getByRole('button', { name: 'Enlazar B2710' });
    expect(enlazar).toBeDisabled();
    expect(within(fila).queryByRole('alert')).toBeNull();
    expect(cuerpos).toEqual([]);
    await elegirEnSelector(within(fila).getByRole('group'), /P-102/);
    await userEvent.click(enlazar);
    await waitFor(() => expect(screen.queryByText('MTV-1002')).toBeNull());
    expect(cuerpos).toContainEqual({
      ruta: 'POST /api/v1/vehiculos/VEH-2003/enlace-motive',
      cuerpo: { vehicle_id: 'MTV-1002' },
    });
  });

  it('el selector manual no ofrece vehículos inactivos ni ya enlazados', async () => {
    renderCatalogos();
    const fila = await filaSinEnlazar('MTV-1002');
    await userEvent.click(within(fila).getByRole('combobox'));
    expect(await screen.findByRole('option', { name: /P-102/ })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /P-090/ })).toBeNull();
    expect(screen.queryByRole('option', { name: /P-101/ })).toBeNull();
  });

  it('un 409 usa el mensaje genérico, sin distinguir la causa', async () => {
    server.use(
      http.post(ruta('/vehiculos/:id/enlace-motive'), () =>
        HttpResponse.json({ codigo: 'otro', mensaje: 'x' }, { status: 409 }),
      ),
    );
    renderCatalogos();
    const fila = await filaSinEnlazar('MTV-1001');
    await userEvent.click(within(fila).getByRole('button', { name: /^Confirmar enlace de B2474/ }));
    expect(await screen.findByText(MENSAJE_CONFLICTO)).toBeInTheDocument();
    expect(screen.getByText('MTV-1001')).toBeInTheDocument();
  });

  it('una lista vacía muestra el estado vacío y «0 sin enlazar»', async () => {
    server.use(
      http.get(ruta('/vehiculos-motive/sin-enlazar'), () =>
        HttpResponse.json({ items: [], cursor_siguiente: null }),
      ),
    );
    renderCatalogos();
    expect(
      await screen.findByText('No hay vehículos de Motive pendientes de enlazar'),
    ).toBeInTheDocument();
    expect(await screen.findByText('0 sin enlazar')).toBeInTheDocument();
  });

  it('un error muestra reintento y el contador no muestra número', async () => {
    server.use(
      http.get(ruta('/vehiculos-motive/sin-enlazar'), () =>
        HttpResponse.json({ codigo: 'x', mensaje: 'x' }, { status: 500 }),
      ),
    );
    renderCatalogos();
    expect(
      await screen.findByText('No se pudo cargar la lista de vehículos de Motive.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(screen.queryByText(/\d+ sin enlazar/)).toBeNull();
  });
});

describe('Enlace de Motive — diálogo «Vehículo en Motive» (R2 a R6)', () => {
  it('muestra el enlace vigente y la historia con la causa legible', async () => {
    renderCatalogos();
    const dialogo = await abrirDialogo('P-101 · ABC-1234');
    expect(await within(dialogo).findByText('MTV-0001')).toBeInTheDocument();
    expect(within(dialogo).getByText('Cambiado por otro vehículo de Motive')).toBeInTheDocument();
    expect(within(dialogo).getByRole('button', { name: 'Cambiar' })).toBeInTheDocument();
    expect(within(dialogo).getByRole('button', { name: 'Quitar enlace' })).toBeInTheDocument();
    expect(within(dialogo).queryByRole('button', { name: 'Enlazar' })).toBeNull();
  });

  it('enlaza un vehículo sin enlace con POST y cuerpo mínimo', async () => {
    renderCatalogos();
    const dialogo = await abrirDialogo('P-102 · DEF-5678');
    expect(await within(dialogo).findByText('Sin enlazar')).toBeInTheDocument();
    expect(within(dialogo).queryByRole('button', { name: 'Quitar enlace' })).toBeNull();
    await elegirEnSelector(dialogo, /MTV-1002/);
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Enlazar' }));
    expect(await within(dialogo).findByText('MTV-1002')).toBeInTheDocument();
    expect(cuerpos).toEqual([
      {
        ruta: 'POST /api/v1/vehiculos/VEH-2003/enlace-motive',
        cuerpo: { vehicle_id: 'MTV-1002' },
      },
    ]);
  });

  it('cambia con confirmación, con PUT y sin POST; el selector no ofrece el enlazado', async () => {
    renderCatalogos();
    const dialogo = await abrirDialogo('P-101 · ABC-1234');
    await within(dialogo).findByText('MTV-0001');
    await userEvent.click(within(dialogo).getByRole('combobox'));
    expect(screen.queryByRole('option', { name: /MTV-0001/ })).toBeNull();
    await userEvent.click(await screen.findByRole('option', { name: /MTV-1002/ }));
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cambiar' }));
    expect(cuerpos).toEqual([]);
    const confirmacion = await screen.findByText(/conservan el vehículo anterior/);
    expect(confirmacion).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar enlace' }));
    await waitFor(() => expect(within(dialogo).getByText('MTV-1002')).toBeInTheDocument());
    expect(cuerpos.map((c) => c.ruta)).toEqual(['PUT /api/v1/vehiculos/VEH-2001/enlace-motive']);
    expect(cuerpos[0]?.cuerpo).toEqual({ vehicle_id: 'MTV-1002' });
    expect(peticiones).not.toContain('POST /api/v1/vehiculos/VEH-2001/enlace-motive');
  });

  it('quita con confirmación y deja «Sin enlazar» con la causa «quitado» en la historia', async () => {
    renderCatalogos();
    const dialogo = await abrirDialogo('P-101 · ABC-1234');
    await within(dialogo).findByText('MTV-0001');
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Quitar enlace' }));
    expect(await screen.findByText(/volverá a «pendiente de enlazar»/)).toBeInTheDocument();
    const botones = screen.getAllByRole('button', { name: 'Quitar enlace' });
    await userEvent.click(botones[botones.length - 1] as HTMLElement);
    expect(await within(dialogo).findByText('Sin enlazar')).toBeInTheDocument();
    expect(within(dialogo).getByText('Enlace quitado')).toBeInTheDocument();
    expect(peticiones).toContain('DELETE /api/v1/vehiculos/VEH-2001/enlace-motive');
    // El vehículo de Motive vuelve a la lista «sin enlazar».
    await waitFor(() => expect(screen.getByText('5 sin enlazar')).toBeInTheDocument());
  });

  it('un vehículo inactivo no ofrece enlazar ni cambiar y muestra la baja en la historia', async () => {
    renderCatalogos();
    const dialogo = await abrirDialogo('P-090 · GHI-0001');
    expect(await within(dialogo).findByText('El vehículo se dio de baja')).toBeInTheDocument();
    expect(within(dialogo).queryByRole('button', { name: 'Enlazar' })).toBeNull();
    expect(within(dialogo).queryByRole('button', { name: 'Cambiar' })).toBeNull();
    expect(within(dialogo).queryByRole('combobox')).toBeNull();
  });

  it('un 404 al cambiar explica que ya no hay enlace vigente y no lo da por hecho', async () => {
    server.use(
      http.put(ruta('/vehiculos/:id/enlace-motive'), () =>
        HttpResponse.json({ codigo: 'no_encontrado', mensaje: 'x' }, { status: 404 }),
      ),
    );
    renderCatalogos();
    const dialogo = await abrirDialogo('P-101 · ABC-1234');
    await within(dialogo).findByText('MTV-0001');
    await elegirEnSelector(dialogo, /MTV-1002/);
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cambiar' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Cambiar enlace' }));
    expect(await screen.findByText(MENSAJE_SIN_ENLACE_VIGENTE)).toBeInTheDocument();
  });

  it('un 403 al leer el enlace muestra el mensaje de permiso', async () => {
    server.use(
      http.get(ruta('/vehiculos/:id/enlace-motive'), () =>
        HttpResponse.json({ codigo: 'prohibido', mensaje: 'x' }, { status: 403 }),
      ),
    );
    renderCatalogos();
    const dialogo = await abrirDialogo('P-101 · ABC-1234');
    expect(
      await within(dialogo).findByText('No tienes permiso para enlazar vehículos de Motive.'),
    ).toBeInTheDocument();
  });
});
