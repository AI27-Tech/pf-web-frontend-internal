/*
 * Vehículos y custodios en /catalogos (adelanto de E8-T16, DEC-142 #6). Corre contra
 * los handlers MSW de `src/mocks/roster.ts`: leen Jefe Operativo y Administrador,
 * escribe solo el Administrador, y el vehículo no lleva cliente (DEC-143).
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
import { API_PREFIX } from '@/lib/constants';
import { mockAccessToken } from '@/mocks/data';
import { handlersRoster, reiniciarRosterMock } from '@/mocks/roster';

const path = (segment: string) => `${API_PREFIX}${segment}`;
const server = setupServer(...handlersRoster);
const logoutSpy = vi.fn();
let rolActual: Rol = Rol.Administrador;
const peticiones: string[] = [];
const cuerpos: unknown[] = [];

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({
    sesion: { accessToken: mockAccessToken(rolActual) },
    usuario: { id: 'u1', rol: rolActual, audiencia: 'Interno' },
    logout: logoutSpy,
  }),
}));

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
  server.events.on('request:start', async ({ request }) => {
    peticiones.push(`${request.method} ${new URL(request.url).pathname}`);
    if (request.method !== 'GET') cuerpos.push(await request.clone().json());
  });
});
afterEach(() => {
  server.resetHandlers();
  reiniciarRosterMock();
  logoutSpy.mockReset();
  rolActual = Rol.Administrador;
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

const filaDe = (texto: string) => screen.getByText(texto).closest('tr');

/** Cada catálogo es una pestaña: se abre antes de leer o escribir en él. */
const abrirPestana = (nombre: 'Vehículos' | 'Custodios') =>
  userEvent.click(screen.getByRole('tab', { name: new RegExp(nombre) }));

/** La lista pagina de 10 en 10: lo agregado al final se encuentra buscándolo. */
const buscar = (placeholder: string, texto: string) =>
  userEvent.type(screen.getByPlaceholderText(placeholder), texto);

describe('Catálogos — acceso por rol', () => {
  it.each([Rol.Monitorista, Rol.Supervisor, Rol.Ejecutivo, Rol.Reaccion, Rol.Cotizacion])(
    '%s ve "sin permiso" y no se piden vehículos ni custodios',
    async (rol) => {
      rolActual = rol;
      renderCatalogos();

      expect(await screen.findByText('Sin permiso')).toBeInTheDocument();
      expect(screen.queryByRole('table')).toBeNull();
      expect(peticiones).toEqual([]);
    },
  );

  it('el Jefe Operativo lee las dos listas sin botones de alta ni edición', async () => {
    rolActual = Rol.JefeOperativo;
    renderCatalogos();

    expect(await screen.findByText('P-101')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Nuevo vehículo' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Editar/ })).toBeNull();
    await abrirPestana('Custodios');
    expect(await screen.findByText('Juan Pérez')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Nuevo custodio' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Editar/ })).toBeNull();
  });

  it('el Coordinador entra y ve la escritura; sin el cambio de `catalogos` cada sección dice "sin permiso" y la sesión sigue', async () => {
    rolActual = Rol.Coordinador;
    renderCatalogos();

    // El `bff` simulado responde 403 al Coordinador, como el servidor hoy.
    expect(
      await screen.findByText('No tienes permiso para consultar los vehículos.'),
    ).toBeInTheDocument();
    // Si la lista no cargó por falta de permiso, tampoco se ofrece el alta.
    expect(screen.queryByRole('button', { name: 'Nuevo vehículo' })).toBeNull();
    await abrirPestana('Custodios');
    expect(
      await screen.findByText('No tienes permiso para consultar los custodios.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Catálogos' })).toBeInTheDocument();
    expect(logoutSpy).not.toHaveBeenCalled();
  });

  it('con el cambio de `catalogos` aplicado, el Coordinador lee y escribe vehículos y custodios', async () => {
    rolActual = Rol.Coordinador;
    server.use(
      http.get(path('/vehiculos'), () =>
        HttpResponse.json({
          items: [
            {
              id: 'VEH-1',
              tipo: 'coche',
              estado: 'activa',
              economico: 'C-01',
              placas: 'AAA-1',
              version: 1,
            },
          ],
          cursor_siguiente: null,
        }),
      ),
      http.get(path('/custodios'), () =>
        HttpResponse.json({
          items: [{ id: 'CUS-1', nombre: 'Elena Soto', estado: 'activo', version: 1 }],
          cursor_siguiente: null,
        }),
      ),
    );
    renderCatalogos();

    expect(await screen.findByText('C-01')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nuevo vehículo' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Editar vehículo C-01 · AAA-1' }),
    ).toBeInTheDocument();
    await abrirPestana('Custodios');
    expect(await screen.findByText('Elena Soto')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nuevo custodio' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Editar custodio Elena Soto' })).toBeInTheDocument();
  });

  it('un 403 de una sola sección no tapa a la otra', async () => {
    server.use(
      http.get(path('/custodios'), () =>
        HttpResponse.json({ codigo: 'prohibido', mensaje: 'x' }, { status: 403 }),
      ),
    );
    renderCatalogos();

    expect(await screen.findByText('P-101')).toBeInTheDocument();
    await abrirPestana('Custodios');
    expect(
      await screen.findByText('No tienes permiso para consultar los custodios.'),
    ).toBeInTheDocument();
    // La otra pestaña sigue a la mano.
    await abrirPestana('Vehículos');
    expect(await screen.findByText('P-101')).toBeInTheDocument();
    expect(logoutSpy).not.toHaveBeenCalled();
  });
});

describe('Catálogos — vehículos', () => {
  it('lista tipo, económico, placas y estado', async () => {
    renderCatalogos();

    const tabla = await screen.findByRole('table', { name: 'Vehículos' });
    await within(tabla).findByText('P-090');
    expect(filaDe('P-090')).toHaveTextContent('GHI-0001');
    expect(filaDe('P-090')).toHaveTextContent('Coche');
    expect(filaDe('P-090')).toHaveTextContent('Inactiva');
    expect(filaDe('M-07')).toHaveTextContent('Moto');
  });

  it('alta feliz: tipo, económico y placas, sin cliente', async () => {
    renderCatalogos();
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo vehículo' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Moto' }));
    await userEvent.type(screen.getByLabelText(/Económico/), 'M-09');
    await userEvent.type(screen.getByLabelText(/Placas/), 'ZZZ-111');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar vehículo' }));

    expect(await screen.findByText('Vehículo creado.')).toBeInTheDocument();
    // El nuevo queda al final (página 2): se encuentra buscándolo.
    await buscar('Buscar por económico o placas', 'M-09');
    await waitFor(() => expect(filaDe('M-09')).toHaveTextContent('ZZZ-111'));
    expect(filaDe('M-09')).toHaveTextContent('Activa');
    expect(cuerpos).toEqual([
      { tipo: 'moto', estado: 'activa', economico: 'M-09', placas: 'ZZZ-111' },
    ]);
  });

  it('al abrir el alta, el foco cae en el tipo (lo único obligatorio)', async () => {
    renderCatalogos();
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo vehículo' }));

    await waitFor(() => expect(screen.getByRole('radio', { name: 'Coche' })).toHaveFocus());
  });

  it('guardar sin tipo marca el error en el campo, no envía nada y devuelve el foco al tipo', async () => {
    renderCatalogos();
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo vehículo' }));
    // El botón no está gris: el motivo se dice en el campo.
    const guardar = screen.getByRole('button', { name: 'Guardar vehículo' });
    expect(guardar).toBeEnabled();
    await userEvent.click(guardar);

    expect(await screen.findByText('Elige coche o moto.')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Coche' })).toHaveFocus();
    expect(cuerpos).toEqual([]);
  });

  it('Enter en un campo envía el alta', async () => {
    renderCatalogos();
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo vehículo' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Coche' }));
    await userEvent.type(screen.getByLabelText(/Económico/), 'P-200{Enter}');

    expect(await screen.findByText('Vehículo creado.')).toBeInTheDocument();
    expect(cuerpos).toEqual([{ tipo: 'coche', estado: 'activa', economico: 'P-200' }]);
  });

  it('desactivar envía solo el estado y la lista lo refleja', async () => {
    renderCatalogos();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Editar vehículo P-102 · DEF-5678' }),
    );
    await userEvent.click(screen.getByRole('switch', { name: 'Vehículo activo' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar vehículo' }));

    expect(await screen.findByText('Vehículo actualizado.')).toBeInTheDocument();
    await waitFor(() => expect(filaDe('P-102')).toHaveTextContent('Inactiva'));
    expect(cuerpos).toEqual([{ estado: 'inactiva' }]);
  });

  it('un 403 al guardar dice que no hay permiso para escribir y no cierra la sesión', async () => {
    server.use(
      http.post(path('/vehiculos'), () =>
        HttpResponse.json({ codigo: 'prohibido', mensaje: 'x' }, { status: 403 }),
      ),
    );
    renderCatalogos();
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo vehículo' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Coche' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar vehículo' }));

    expect(
      await screen.findByText('No tienes permiso para dar de alta o editar vehículos.'),
    ).toBeInTheDocument();
    expect(logoutSpy).not.toHaveBeenCalled();
  });

  it('un 400 dice que se revise la captura', async () => {
    server.use(
      http.post(path('/vehiculos'), () =>
        HttpResponse.json({ codigo: 'validacion', mensaje: 'x' }, { status: 400 }),
      ),
    );
    renderCatalogos();
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo vehículo' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Coche' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar vehículo' }));

    expect(
      await screen.findByText('El servicio rechazó los datos del vehículo. Revisa la captura.'),
    ).toBeInTheDocument();
  });
});

describe('Catálogos — custodios', () => {
  it('lista nombre, teléfono y estado', async () => {
    renderCatalogos();

    await abrirPestana('Custodios');
    await screen.findByRole('table', { name: 'Custodios' });
    await waitFor(() => expect(filaDe('Juan Pérez')).toHaveTextContent('+52 55 1000 0001'));
    await buscar('Buscar por nombre o teléfono', 'Rosa');
    await waitFor(() => expect(filaDe('Rosa Díaz')).toHaveTextContent('Inactivo'));
  });

  it('alta feliz con nombre y teléfono', async () => {
    renderCatalogos();
    await abrirPestana('Custodios');
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo custodio' }));
    await userEvent.type(screen.getByLabelText(/Nombre/), 'Carla Ruiz');
    await userEvent.type(screen.getByLabelText(/Teléfono/), '+52 55 2000 0000');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar custodio' }));

    expect(await screen.findByText('Custodio creado.')).toBeInTheDocument();
    await buscar('Buscar por nombre o teléfono', 'Carla');
    await waitFor(() => expect(filaDe('Carla Ruiz')).toHaveTextContent('Activo'));
    expect(cuerpos).toEqual([
      { nombre: 'Carla Ruiz', estado: 'activo', telefono: '+52 55 2000 0000' },
    ]);
  });

  it('guardar sin nombre marca el error en el campo, no envía nada y deja el foco en el nombre', async () => {
    renderCatalogos();
    await abrirPestana('Custodios');
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo custodio' }));
    // El botón no está gris: el motivo se dice en el campo.
    const guardar = screen.getByRole('button', { name: 'Guardar custodio' });
    expect(guardar).toBeEnabled();
    await userEvent.click(guardar);

    expect(await screen.findByText('Escribe el nombre del custodio.')).toBeInTheDocument();
    expect(screen.getByLabelText(/Nombre/)).toHaveFocus();
    expect(cuerpos).toEqual([]);
  });

  it('un nombre de solo espacios cuenta como vacío', async () => {
    renderCatalogos();
    await abrirPestana('Custodios');
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo custodio' }));
    await userEvent.type(screen.getByLabelText(/Nombre/), '   ');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar custodio' }));

    expect(await screen.findByText('Escribe el nombre del custodio.')).toBeInTheDocument();
    expect(cuerpos).toEqual([]);
  });

  it('el error se va en cuanto se corrige, sin volver a guardar', async () => {
    renderCatalogos();
    await abrirPestana('Custodios');
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo custodio' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar custodio' }));
    await screen.findByText('Escribe el nombre del custodio.');

    await userEvent.type(screen.getByLabelText(/Nombre/), 'Carla');

    await waitFor(() => expect(screen.queryByText('Escribe el nombre del custodio.')).toBeNull());
  });

  it('al abrir el alta, el foco cae en el nombre', async () => {
    renderCatalogos();
    await abrirPestana('Custodios');
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo custodio' }));

    await waitFor(() => expect(screen.getByLabelText(/Nombre/)).toHaveFocus());
  });

  it('un teléfono con letras se avisa al salir del campo y no se envía', async () => {
    renderCatalogos();
    await abrirPestana('Custodios');
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo custodio' }));
    await userEvent.type(screen.getByLabelText(/Nombre/), 'Carla Ruiz');
    await userEvent.type(screen.getByLabelText(/Teléfono/), '55 abcd 0001');
    await userEvent.tab();

    expect(await screen.findByText(/Usa solo números/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Guardar custodio' }));
    expect(screen.getByLabelText(/Teléfono/)).toHaveFocus();
    expect(cuerpos).toEqual([]);
  });

  it('un teléfono con muy pocos dígitos dice el rango permitido', async () => {
    renderCatalogos();
    await abrirPestana('Custodios');
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo custodio' }));
    await userEvent.type(screen.getByLabelText(/Nombre/), 'Carla Ruiz');
    await userEvent.type(screen.getByLabelText(/Teléfono/), '12345');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar custodio' }));

    expect(await screen.findByText(/entre 7 y 15 dígitos/)).toBeInTheDocument();
    expect(cuerpos).toEqual([]);
  });

  it('el teléfono es opcional: sin él, el alta se envía', async () => {
    renderCatalogos();
    await abrirPestana('Custodios');
    await userEvent.click(await screen.findByRole('button', { name: 'Nuevo custodio' }));
    await userEvent.type(screen.getByLabelText(/Nombre/), 'Carla Ruiz{Enter}');

    expect(await screen.findByText('Custodio creado.')).toBeInTheDocument();
    expect(cuerpos).toEqual([{ nombre: 'Carla Ruiz', estado: 'activo' }]);
  });

  it('un teléfono antiguo con otro formato no impide cambiar el estado', async () => {
    server.use(
      http.get(path('/custodios'), () =>
        HttpResponse.json({
          items: [
            {
              id: 'CUS-3006',
              nombre: 'Rosa Díaz',
              telefono: 'ext 123',
              estado: 'activo',
              version: 1,
            },
          ],
          cursor_siguiente: null,
        }),
      ),
    );
    renderCatalogos();
    await abrirPestana('Custodios');
    await userEvent.click(await screen.findByRole('button', { name: 'Editar custodio Rosa Díaz' }));
    await userEvent.click(screen.getByRole('switch', { name: 'Custodio activo' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar custodio' }));

    expect(await screen.findByText('Custodio actualizado.')).toBeInTheDocument();
    expect(cuerpos).toEqual([{ estado: 'inactivo' }]);
  });

  it('editar sin cambios deja el guardado deshabilitado', async () => {
    renderCatalogos();
    await abrirPestana('Custodios');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Editar custodio Juan Pérez' }),
    );

    expect(screen.getByRole('button', { name: 'Guardar custodio' })).toBeDisabled();
  });
});

describe('Catálogos — contadores, paginación y búsqueda', () => {
  it('cada pestaña muestra cuántos registros tiene', async () => {
    renderCatalogos();

    expect(await screen.findByRole('tab', { name: /Vehículos\s*12/ })).toBeInTheDocument();
    expect(await screen.findByRole('tab', { name: /Custodios\s*14/ })).toBeInTheDocument();
  });

  it('el botón de alta está en el encabezado y cambia con la pestaña', async () => {
    renderCatalogos();
    await screen.findByText('P-101');

    expect(screen.getByRole('button', { name: 'Nuevo vehículo' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Nuevo custodio' })).toBeNull();

    await abrirPestana('Custodios');
    expect(await screen.findByRole('button', { name: 'Nuevo custodio' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Nuevo vehículo' })).toBeNull();

    // Abre el alta de la pestaña activa, no la de la otra.
    await userEvent.click(screen.getByRole('button', { name: 'Nuevo custodio' }));
    expect(await screen.findByRole('dialog', { name: 'Nuevo custodio' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Nuevo vehículo' })).toBeNull();
  });

  it('pagina de 10 en 10 sin volver a pedir la lista', async () => {
    renderCatalogos();
    await screen.findByText('P-101');
    expect(screen.queryByText('P-106')).toBeNull();
    const pedidos = peticiones.filter((p) => p === 'GET /api/v1/vehiculos').length;

    await userEvent.click(
      // Pagination de la librería rotula en inglés (Next page); acepta también el texto en español.
      screen.getByRole('button', { name: /next page|página siguiente/i }),
    );

    expect(await screen.findByText('P-106')).toBeInTheDocument();
    expect(screen.queryByText('P-101')).toBeNull();
    expect(peticiones.filter((p) => p === 'GET /api/v1/vehiculos')).toHaveLength(pedidos);
  });

  it('la búsqueda ignora acentos y mayúsculas', async () => {
    renderCatalogos();
    await abrirPestana('Custodios');
    await screen.findByText('Ana López');

    await buscar('Buscar por nombre o teléfono', 'PEREZ');

    await waitFor(() => expect(screen.queryByText('Ana López')).toBeNull());
    expect(screen.getByText('Juan Pérez')).toBeInTheDocument();
  });

  it('sin coincidencias avisa y "Limpiar filtros" devuelve la lista', async () => {
    renderCatalogos();
    await screen.findByText('P-101');

    await buscar('Buscar por económico o placas', 'zzzz');
    expect(await screen.findByText('Sin resultados')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(await screen.findByText('P-101')).toBeInTheDocument();
  });
});
