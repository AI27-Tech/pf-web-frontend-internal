/*
 * Enlace de vehículos de Motive en /catalogos (E2-T12, DEC-163, E5-HU-039). La tabla de vehículos
 * muestra el estado de enlace y el modal «Vehículo en Motive» hace la operación. Corre contra los
 * handlers MSW de `src/mocks/roster.ts` y `src/mocks/enlacesMotive.ts`.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
import { TEXTO_LISTA_PARCIAL } from '@/features/catalogos/enlaceMotive/AvisoSinEnlazarParcial';
import { CLAVE_ENLACES_VIGENTES } from '@/features/catalogos/enlaceMotive/useEnlaceMotive';
import { API_PREFIX } from '@/lib/constants';
import { MAX_PAGINAS } from '@/lib/api/enlacesMotive';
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
  return { ...render(<Catalogos />, { wrapper: Wrapper }), client };
}

const filaDe = (texto: string) => screen.getByText(texto).closest('tr') as HTMLElement;

/** Abre el modal del vehículo cuyo botón tiene este nombre accesible. */
async function abrirModal(nombreBoton: string) {
  await userEvent.click(await screen.findByRole('button', { name: nombreBoton }));
  const dialogo = await screen.findByRole('dialog');
  await within(dialogo).findByText('Estado en Motive');
  return dialogo;
}

async function elegirOpcion(dialogo: HTMLElement, opcion: RegExp) {
  await userEvent.click(within(dialogo).getByRole('combobox'));

  await userEvent.click(await screen.findByRole('option', { name: opcion }));
}

/** Abre el panel «Filtros». */
async function abrirFiltros() {
  await userEvent.click(screen.getByRole('button', { name: 'Filtros' }));
  return screen.findByRole('dialog', { name: 'Filtros' });
}

/** Abre el panel «Filtros» y elige una opción de un filtro por su etiqueta. */
async function elegirFiltro(etiqueta: string, opcion: string) {
  const panel = screen.queryByRole('dialog', { name: 'Filtros' }) ?? (await abrirFiltros());
  const campo = within(panel).getByText(etiqueta).closest('label')?.parentElement as HTMLElement;
  await userEvent.click(within(campo).getByRole('button'));
  // El listbox sale en un portal fuera del panel: un clic con puntero lo cerraría antes de elegir.
  fireEvent.click(await screen.findByRole('option', { name: opcion }));
}

/** Elige una opción del filtro «Enlace». */
async function filtrarPorEnlace(opcion: 'Enlazado' | 'Sin enlazar') {
  await elegirFiltro('Enlace', opcion);
}
describe('Enlace de Motive — acceso por rol (R1)', () => {
  it('el jefe operativo ve la columna «Motive», sin «Editar» ni alta', async () => {
    renderCatalogos();
    expect(await screen.findByText('P-101')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Motive' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Cambiar o quitar el enlace de P-101 · ABC-1234' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Editar/ })).toBeNull();
  });

  it('el coordinador ve la columna «Motive» y también «Editar»', async () => {
    rolActual = Rol.Coordinador;
    renderCatalogos();
    expect(await screen.findByText('P-101')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Motive' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Editar/ }).length).toBeGreaterThan(0);
  });

  it('el monitorista no llega a la sección ni se piden datos de Motive', async () => {
    rolActual = Rol.Monitorista;
    renderCatalogos();
    expect(await screen.findByText('Sin permiso')).toBeInTheDocument();
    expect(screen.queryByText(/\d+ sin enlazar/)).toBeNull();
    expect(peticiones).toEqual([]);
  });
});

describe('Enlace de Motive — estado en la tabla (R2, R3)', () => {
  it('marca cada vehículo: enlazado con su vehicle_id, sin enlazar en neutro o no aplica', async () => {
    renderCatalogos();
    await screen.findByText('P-101');
    await waitFor(() => expect(within(filaDe('P-101')).getByText('Enlazado')).toBeInTheDocument());
    expect(within(filaDe('P-101')).getByText('MTV-0001')).toBeInTheDocument();
    expect(within(filaDe('P-102')).getByText('Sin enlazar')).toBeInTheDocument();
    // El vehículo de Motive al que está enlazado va en su propia columna.
    expect(screen.getByRole('columnheader', { name: 'ID en Motive' })).toBeInTheDocument();
    const celdaId = within(filaDe('P-101')).getByText('MTV-0001').closest('td') as HTMLElement;
    expect(within(celdaId).queryByText('Enlazado')).toBeNull();
    expect(within(filaDe('P-101')).getByText('Enlazado').closest('td')).not.toBe(celdaId);
    expect(within(filaDe('P-090')).getByText('No aplica')).toBeInTheDocument();
    // El vehículo inactivo no ofrece operar con Motive.
    expect(within(filaDe('P-090')).queryByRole('button')).toBeNull();
  });

  it('no hay lista aparte de «sin enlazar»; el contador neutro está en la cabecera (DEC-169 #4)', async () => {
    renderCatalogos();
    await screen.findByText('P-101');
    expect(screen.queryByText('Vehículos de Motive sin enlazar')).toBeNull();
    const contador = await screen.findByText('4 sin enlazar');
    expect(contador.className).toMatch(/neutral/);
    expect(contador.className).not.toMatch(/alert|danger|warning/);
  });

  it('el contador baja al enlazar un vehículo de Motive', async () => {
    renderCatalogos();
    await screen.findByText('P-102');
    expect(await screen.findByText('4 sin enlazar')).toBeInTheDocument();
    const dialogo = await abrirModal('Enlazar P-102 · DEF-5678 con Motive');
    await elegirOpcion(dialogo, /MTV-1002/);
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Enlazar' }));
    expect(await screen.findByText('3 sin enlazar')).toBeInTheDocument();
  });

  it('con la lista vacía el contador dice «0 sin enlazar»', async () => {
    server.use(
      http.get(ruta('/vehiculos-motive/sin-enlazar'), () =>
        HttpResponse.json({ items: [], cursor_siguiente: null }),
      ),
    );
    renderCatalogos();
    expect(await screen.findByText('0 sin enlazar')).toBeInTheDocument();
  });

  it('si la lista de Motive falla, el contador no muestra número', async () => {
    server.use(
      http.get(ruta('/vehiculos-motive/sin-enlazar'), () =>
        HttpResponse.json({ codigo: 'x', mensaje: 'x' }, { status: 500 }),
      ),
    );
    renderCatalogos();
    await screen.findByText('P-101');
    await waitFor(() => expect(peticiones.some((p) => p.endsWith('/sin-enlazar'))).toBe(true));
    expect(screen.queryByText(/\d+ sin enlazar/)).toBeNull();
  });

  it('el enlace se opera con un icono de «Acciones», antes de «Editar», y la celda «Motive» no es un botón', async () => {
    rolActual = Rol.Coordinador;
    renderCatalogos();
    await screen.findByText('P-101');
    expect(screen.getByRole('columnheader', { name: 'Acciones' })).toBeInTheDocument();
    const enlazado = await within(filaDe('P-101')).findByRole('button', {
      name: /^Cambiar o quitar el enlace de /,
    });
    const sinEnlace = within(filaDe('P-102')).getByRole('button', {
      name: /^Enlazar .* con Motive$/,
    });
    // El icono va antes que «Editar» en cada fila.
    for (const [boton, fila] of [
      [enlazado, filaDe('P-101')],
      [sinEnlace, filaDe('P-102')],
    ] as const) {
      const editar = within(fila).getByRole('button', { name: /^Editar / });
      expect(boton.compareDocumentPosition(editar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    // La celda «Motive» solo muestra el estado: no hay botón dentro de ella.
    const celdaMotive = within(filaDe('P-101')).getByText('MTV-0001').closest('td') as HTMLElement;
    expect(within(celdaMotive).queryByRole('button')).toBeNull();
  });

  it('el icono de «Acciones» abre el modal del vehículo', async () => {
    renderCatalogos();
    await screen.findByText('P-101');
    const icono = await within(filaDe('P-101')).findByRole('button', {
      name: /^Cambiar o quitar el enlace de /,
    });
    await userEvent.click(icono);
    expect(
      await within(await screen.findByRole('dialog')).findByText('MTV-0001'),
    ).toBeInTheDocument();
  });
});
describe('Enlace de Motive — filtro «Enlace» y tope de páginas (DEC-173)', () => {
  it('el filtro «Sin enlazar» deja solo los vehículos activos sin enlace', async () => {
    renderCatalogos();
    await screen.findByText('P-101');
    await waitFor(() => expect(within(filaDe('P-101')).getByText('Enlazado')).toBeInTheDocument());
    await filtrarPorEnlace('Sin enlazar');
    await waitFor(() => expect(screen.queryByText('P-101')).toBeNull());
    expect(screen.getByText('P-102')).toBeInTheDocument();
    // Los inactivos («No aplica») no son pendientes de enlazar.
    expect(screen.queryByText('P-090')).toBeNull();
  });

  it('el filtro «Enlazado» deja solo los vehículos con enlace vigente', async () => {
    renderCatalogos();
    await screen.findByText('P-101');
    await waitFor(() => expect(within(filaDe('P-101')).getByText('Enlazado')).toBeInTheDocument());
    await filtrarPorEnlace('Enlazado');
    await waitFor(() => expect(screen.queryByText('P-102')).toBeNull());
    expect(screen.getByText('P-101')).toBeInTheDocument();
  });

  it('un vehículo de Motive sin par en el catálogo no aparece en el filtro, pero sí en el contador y el selector', async () => {
    renderCatalogos();
    await screen.findByText('P-101');
    // B2710 no tiene vehículo en el catálogo: el contador lo cuenta (4) y el filtro no lo muestra.
    expect(await screen.findByText('4 sin enlazar')).toBeInTheDocument();
    await filtrarPorEnlace('Sin enlazar');
    expect(screen.queryByText('B2710')).toBeNull();
    await userEvent.click(
      await screen.findByRole('button', { name: /^Enlazar P-102 .* con Motive$/ }),
    );
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('combobox'));
    expect(await screen.findByRole('option', { name: /^B2710 · MTV-1002/ })).toBeInTheDocument();
  });

  it('al llegar al tope de páginas avisa que la cifra es parcial y el contador muestra «N+»', async () => {
    let pagina = 0;
    server.use(
      http.get(ruta('/vehiculos-motive/sin-enlazar'), () => {
        pagina += 1;
        return HttpResponse.json({
          items: [
            {
              fuente: 'motive',
              vehicle_id: `MTV-P${pagina}`,
              number: `Z${pagina}`,
              vin: null,
              primera_muestra_en: '2026-12-01T08:00:00Z',
              ultima_muestra_en: '2026-12-08T08:00:00Z',
              sugerencias: [],
            },
          ],
          cursor_siguiente: `p${pagina}`,
        });
      }),
    );
    renderCatalogos();
    expect(await screen.findByText(`${MAX_PAGINAS}+ sin enlazar`)).toBeInTheDocument();
    expect(screen.getByText(TEXTO_LISTA_PARCIAL)).toBeInTheDocument();
  });

  it('el contador y el aviso solo se ven en la pestaña «Vehículos»', async () => {
    renderCatalogos();
    expect(await screen.findByText('4 sin enlazar')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: /Custodios/ }));
    await waitFor(() => expect(screen.queryByText(/\d+\+? sin enlazar/)).toBeNull());
    await userEvent.click(screen.getByRole('tab', { name: /Vehículos/ }));
    expect(await screen.findByText('4 sin enlazar')).toBeInTheDocument();
  });

  it('el aviso de cifra parcial tampoco aparece en la pestaña «Custodios»', async () => {
    server.use(
      http.get(ruta('/vehiculos-motive/sin-enlazar'), ({ request }) => {
        const pagina = Number(new URL(request.url).searchParams.get('cursor')?.slice(1) ?? 0) + 1;
        return HttpResponse.json({
          items: [
            {
              fuente: 'motive',
              vehicle_id: `MTV-P${pagina}`,
              number: `Z${pagina}`,
              vin: null,
              primera_muestra_en: '2026-12-01T08:00:00Z',
              ultima_muestra_en: '2026-12-08T08:00:00Z',
              sugerencias: [],
            },
          ],
          cursor_siguiente: `p${pagina}`,
        });
      }),
    );
    renderCatalogos();
    expect(await screen.findByText(TEXTO_LISTA_PARCIAL)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: /Custodios/ }));
    await waitFor(() => expect(screen.queryByText(TEXTO_LISTA_PARCIAL)).toBeNull());
  });
  it('con la lista completa no hay aviso de cifra parcial', async () => {
    renderCatalogos();
    expect(await screen.findByText('4 sin enlazar')).toBeInTheDocument();
    expect(screen.queryByText(TEXTO_LISTA_PARCIAL)).toBeNull();
  });
});
describe('Enlace de Motive — enlaces vigentes que fallan (R11)', () => {
  it('no presenta «Sin enlazar» ni ofrece el filtro o el icono cuando no se sabe el estado', async () => {
    server.use(
      http.get(ruta('/enlaces-motive'), () =>
        HttpResponse.json({ codigo: 'x', mensaje: 'x' }, { status: 500 }),
      ),
    );
    renderCatalogos();
    await screen.findByText('P-101');
    await waitFor(() => expect(within(filaDe('P-101')).getByText('Sin dato')).toBeInTheDocument());
    expect(within(filaDe('P-102')).getByText('Sin dato')).toBeInTheDocument();
    expect(screen.queryByText('Sin enlazar')).toBeNull();
    expect(
      screen.queryByRole('button', { name: /con Motive$|^Cambiar o quitar el enlace/ }),
    ).toBeNull();
    const panel = await abrirFiltros();
    expect(within(panel).queryByText('Enlace')).toBeNull();
  });

  it('limpia solo el filtro retirado y conserva los demás cuando los enlaces pasan a error', async () => {
    const { client } = renderCatalogos();
    await screen.findByText('P-101');
    await waitFor(() => expect(within(filaDe('P-101')).getByText('Enlazado')).toBeInTheDocument());
    await elegirFiltro('Tipo', 'Coche');
    await waitFor(() => expect(screen.queryByText('M-07')).toBeNull());
    await filtrarPorEnlace('Sin enlazar');
    await waitFor(() => expect(screen.queryByText('P-101')).toBeNull());
    expect(screen.getByText('P-102')).toBeInTheDocument();

    server.use(
      http.get(ruta('/enlaces-motive'), () =>
        HttpResponse.json({ codigo: 'x', mensaje: 'x' }, { status: 500 }),
      ),
    );
    await client.invalidateQueries({ queryKey: CLAVE_ENLACES_VIGENTES });

    await waitFor(() => expect(within(filaDe('P-101')).getByText('Sin dato')).toBeInTheDocument());
    // El filtro de enlace desaparece sin borrar el filtro de tipo.
    expect(screen.getByText('P-102')).toBeInTheDocument();
    expect(screen.queryByText('M-07')).toBeNull();
    const panel = screen.queryByRole('dialog', { name: 'Filtros' }) ?? (await abrirFiltros());
    expect(within(panel).queryByText('Enlace')).toBeNull();
  });

  it('no ofrece el filtro cuando el recorrido de enlaces vigentes llega al tope', async () => {
    server.use(
      http.get(ruta('/enlaces-motive'), ({ request }) => {
        const cursor = new URL(request.url).searchParams.get('cursor');
        const pagina = cursor ? Number(cursor.slice(1)) : 0;
        return HttpResponse.json({ items: [], cursor_siguiente: `c${pagina + 1}` });
      }),
    );
    renderCatalogos();
    await screen.findByText('P-101');
    await waitFor(() => expect(within(filaDe('P-101')).getByText('Sin dato')).toBeInTheDocument());
    const panel = await abrirFiltros();
    expect(within(panel).queryByText('Enlace')).toBeNull();
  });
});
describe('Enlace de Motive — enlazar en el modal (R4, R7)', () => {
  it('sin sugerencias: elige a mano, envía POST con el cuerpo mínimo y la tabla se actualiza', async () => {
    renderCatalogos();
    await screen.findByText('P-102');
    const dialogo = await abrirModal('Enlazar P-102 · DEF-5678 con Motive');
    expect(within(dialogo).getByText('Sin enlazar')).toBeInTheDocument();
    expect(within(dialogo).queryByRole('alert')).toBeNull();
    expect(within(dialogo).getByRole('button', { name: 'Enlazar' })).toBeDisabled();
    expect(cuerpos).toEqual([]);
    await elegirOpcion(dialogo, /MTV-1002/);
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Enlazar' }));
    expect(await within(dialogo).findByText('Enlazado')).toBeInTheDocument();
    expect(cuerpos).toEqual([
      { ruta: 'POST /api/v1/vehiculos/VEH-2003/enlace-motive', cuerpo: { vehicle_id: 'MTV-1002' } },
    ]);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(within(filaDe('P-102')).getByText('MTV-1002')).toBeInTheDocument());
  });

  it('con sugerencia: la marca como «Sugerida», la ofrece primero y no la preselecciona', async () => {
    renderCatalogos();
    await screen.findByText('P-101');
    await userEvent.type(screen.getByPlaceholderText('Buscar por económico o placas'), 'B2474');
    const dialogo = await abrirModal('Enlazar B2474 · MTV-2474 con Motive');
    expect(
      within(dialogo).getByText(/Motive reporta un vehículo con el número económico B2474/),
    ).toBeInTheDocument();
    expect(within(dialogo).getByRole('button', { name: 'Enlazar' })).toBeDisabled();
    await userEvent.click(within(dialogo).getByRole('combobox'));
    const opciones = await screen.findAllByRole('option');
    expect(opciones[0]).toHaveTextContent('Sugerido · B2474 · MTV-1001');
    expect(opciones.slice(1).every((o) => !/Sugerido/.test(o.textContent ?? ''))).toBe(true);
    expect(cuerpos).toEqual([]);
    await userEvent.click(opciones[0] as HTMLElement);
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Enlazar' }));
    expect(await within(dialogo).findByText('Enlazado')).toBeInTheDocument();
    expect(cuerpos).toEqual([
      { ruta: 'POST /api/v1/vehiculos/VEH-2013/enlace-motive', cuerpo: { vehicle_id: 'MTV-1001' } },
    ]);
  });

  it('un 409 usa el mensaje genérico y conserva la selección', async () => {
    server.use(
      http.post(ruta('/vehiculos/:id/enlace-motive'), () =>
        HttpResponse.json({ codigo: 'otro', mensaje: 'x' }, { status: 409 }),
      ),
    );
    renderCatalogos();
    await screen.findByText('P-102');
    const dialogo = await abrirModal('Enlazar P-102 · DEF-5678 con Motive');
    await elegirOpcion(dialogo, /MTV-1002/);
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Enlazar' }));
    expect(await within(dialogo).findByRole('alert')).toHaveTextContent(MENSAJE_CONFLICTO);
    expect(within(dialogo).getByRole('button', { name: 'Enlazar' })).toBeEnabled();
  });

  it('sin vehículos de Motive pendientes, el selector queda deshabilitado y lo explica', async () => {
    server.use(
      http.get(ruta('/vehiculos-motive/sin-enlazar'), () =>
        HttpResponse.json({ items: [], cursor_siguiente: null }),
      ),
    );
    renderCatalogos();
    await screen.findByText('P-102');
    const dialogo = await abrirModal('Enlazar P-102 · DEF-5678 con Motive');
    expect(
      await within(dialogo).findByText('No hay vehículos de Motive pendientes de enlazar.'),
    ).toBeInTheDocument();
    expect(within(dialogo).getByRole('combobox')).toBeDisabled();
  });

  it('si la lista de Motive falla, ofrece reintentar', async () => {
    server.use(
      http.get(ruta('/vehiculos-motive/sin-enlazar'), () =>
        HttpResponse.json({ codigo: 'x', mensaje: 'x' }, { status: 500 }),
      ),
    );
    renderCatalogos();
    await screen.findByText('P-102');
    const dialogo = await abrirModal('Enlazar P-102 · DEF-5678 con Motive');
    expect(
      await within(dialogo).findByText('No se pudo cargar la lista de vehículos de Motive.'),
    ).toBeInTheDocument();
    expect(within(dialogo).getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });
});

describe('Enlace de Motive — cambiar, quitar e historia (R3, R5, R6)', () => {
  it('muestra el enlace vigente y la historia con la causa legible', async () => {
    renderCatalogos();
    await screen.findByText('P-101');
    const dialogo = await abrirModal('Cambiar o quitar el enlace de P-101 · ABC-1234');
    expect(within(dialogo).getByText('MTV-0001')).toBeInTheDocument();
    expect(within(dialogo).queryByRole('button', { name: 'Enlazar' })).toBeNull();
    await userEvent.click(within(dialogo).getByRole('tab', { name: /Historia/ }));
    expect(
      await within(dialogo).findByText('Cambiado por otro vehículo de Motive'),
    ).toBeInTheDocument();
  });

  it('cambia con confirmación dentro del mismo modal, con PUT y sin POST', async () => {
    renderCatalogos();
    await screen.findByText('P-101');
    const dialogo = await abrirModal('Cambiar o quitar el enlace de P-101 · ABC-1234');
    await userEvent.click(within(dialogo).getByRole('combobox'));
    expect(screen.queryByRole('option', { name: /MTV-0001/ })).toBeNull();
    await userEvent.click(await screen.findByRole('option', { name: /MTV-1002/ }));
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cambiar' }));
    expect(await within(dialogo).findByText(/conservan el vehículo anterior/)).toBeInTheDocument();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(cuerpos).toEqual([]);
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Sí, cambiar enlace' }));
    await waitFor(() => expect(within(dialogo).getByText('MTV-1002')).toBeInTheDocument());
    expect(cuerpos.map((c) => c.ruta)).toEqual(['PUT /api/v1/vehiculos/VEH-2001/enlace-motive']);
    expect(cuerpos[0]?.cuerpo).toEqual({ vehicle_id: 'MTV-1002' });
  });

  it('cancelar la confirmación no envía nada', async () => {
    renderCatalogos();
    await screen.findByText('P-101');
    const dialogo = await abrirModal('Cambiar o quitar el enlace de P-101 · ABC-1234');
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Quitar enlace' }));
    expect(
      await within(dialogo).findByText(/volverá a «pendiente de enlazar»/),
    ).toBeInTheDocument();
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cancelar' }));
    expect(within(dialogo).queryByText(/volverá a «pendiente de enlazar»/)).toBeNull();
    expect(peticiones.some((p) => p.startsWith('DELETE'))).toBe(false);
  });

  it('quita con confirmación y deja «Sin enlazar» con la causa «quitado» en la historia', async () => {
    renderCatalogos();
    await screen.findByText('P-101');
    const dialogo = await abrirModal('Cambiar o quitar el enlace de P-101 · ABC-1234');
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Quitar enlace' }));
    await userEvent.click(
      await within(dialogo).findByRole('button', { name: 'Sí, quitar enlace' }),
    );
    expect(await within(dialogo).findByText('Sin enlazar')).toBeInTheDocument();
    expect(peticiones).toContain('DELETE /api/v1/vehiculos/VEH-2001/enlace-motive');
    await userEvent.click(within(dialogo).getByRole('tab', { name: /Historia/ }));
    expect(await within(dialogo).findByText('Enlace quitado')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(within(filaDe('P-101')).getByText('Sin enlazar')).toBeInTheDocument(),
    );
  });

  it('un 404 al cambiar explica que ya no hay enlace vigente y no lo da por hecho', async () => {
    server.use(
      http.put(ruta('/vehiculos/:id/enlace-motive'), () =>
        HttpResponse.json({ codigo: 'no_encontrado', mensaje: 'x' }, { status: 404 }),
      ),
    );
    renderCatalogos();
    await screen.findByText('P-101');
    const dialogo = await abrirModal('Cambiar o quitar el enlace de P-101 · ABC-1234');
    await elegirOpcion(dialogo, /MTV-1002/);
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cambiar' }));
    await userEvent.click(
      await within(dialogo).findByRole('button', { name: 'Sí, cambiar enlace' }),
    );
    expect(await within(dialogo).findByText(MENSAJE_SIN_ENLACE_VIGENTE)).toBeInTheDocument();
  });

  it('un 403 al leer el enlace muestra el mensaje de permiso', async () => {
    server.use(
      http.get(ruta('/vehiculos/:id/enlace-motive'), () =>
        HttpResponse.json({ codigo: 'prohibido', mensaje: 'x' }, { status: 403 }),
      ),
    );
    renderCatalogos();
    await screen.findByText('P-101');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Cambiar o quitar el enlace de P-101 · ABC-1234' }),
    );
    expect(
      await screen.findByText('No tienes permiso para enlazar vehículos de Motive.'),
    ).toBeInTheDocument();
  });
});

describe('Enlace de Motive — carga del modal', () => {
  it('mientras llega el enlace muestra un esqueleto con la forma del modal y luego el contenido', async () => {
    let liberar: () => void = () => undefined;
    const espera = new Promise<void>((resolver) => {
      liberar = resolver;
    });
    server.use(
      http.get(ruta('/vehiculos/:id/enlace-motive'), async () => {
        await espera;
        return HttpResponse.json({ vehiculo_id: 'VEH-2003', vigente: null, historia: [] });
      }),
    );
    renderCatalogos();
    await screen.findByText('P-102');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Enlazar P-102 · DEF-5678 con Motive' }),
    );
    const dialogo = await screen.findByRole('dialog');
    const esqueleto = await within(dialogo).findByRole('status', { name: 'Cargando enlace' });
    expect(esqueleto).toHaveAttribute('aria-busy', 'true');
    // Resumen (4 campos de 2 líneas), pestañas (2), selector (2) y botones (2).
    expect(esqueleto.querySelectorAll('[class*="skeleton"]').length).toBe(4 * 2 + 2 + 2 + 2);
    expect(within(dialogo).queryByRole('tab')).toBeNull();
    liberar();
    expect(await within(dialogo).findByRole('tab', { name: 'Enlace' })).toBeInTheDocument();
    expect(within(dialogo).queryByRole('status', { name: 'Cargando enlace' })).toBeNull();
  });
});
