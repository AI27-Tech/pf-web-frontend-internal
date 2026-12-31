/*
 * Pruebas de integración de la vista de histórico (E8-T13, tarea 13).
 *
 * Con MSW + react-query, ejercen el comportamiento probatorio:
 * - registrar una nota y verla en la bitácora sin alterar las previas;
 * - abrir y cerrar una estadía con duración derivada;
 * - segunda incidencia del mismo tipo rechazada con `condicion_ya_abierta`;
 * - resolución por Supervisor; 403 para un rol sin facultad (Monitorista);
 * - append-only: la vista no ofrece editar ni borrar;
 * - línea de tiempo: el más reciente primero, filtro por tipo y un solo «Resolver incidencia».
 *
 * Las capturas viven en modales: cada prueba abre el modal antes de escribir y
 * busca el botón de envío dentro de él.
 */

import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, cleanup, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import type { ReactNode } from 'react';
import { Rol } from '@ai27-tech/contracts/roles';

import { HistoricoViaje } from '@/features/viajes/historico/HistoricoViaje';
import { ViajeShell } from '@/features/viajes/ViajeShell';
import { API_PREFIX } from '@/lib/constants';

const path = (segment: string) => `${API_PREFIX}${segment}`;
const server = setupServer();

// Rol efectivo de la sesión; cada prueba lo ajusta antes de renderizar.
let rolActual: Rol = Rol.Supervisor;
vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({
    sesion: { accessToken: 'token-de-prueba' },
    usuario: { id: 'u1', rol: rolActual, audiencia: 'interno' },
  }),
}));

// El Breadcrumb renderiza enlaces con `Link` del router; aquí basta un `<a href>`
// que conserve la ruta recibida en `to` (la traducción la hace `EnlaceRuta`).
// `navigate` estable para comprobar que un 404 de estadía o incidencia no saca de la vista.
const navigateMock = vi.hoisted(() => vi.fn());
vi.mock('@tanstack/react-router', async () => {
  const { createElement } = await import('react');
  return {
    useNavigate: () => navigateMock,
    Link: ({ to, children }: { to: string; children?: unknown }) =>
      createElement('a', { href: to }, children as never),
  };
});

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  rolActual = Rol.Supervisor;
  navigateMock.mockReset();
});
afterAll(() => server.close());

const bitacoraVacia = { items: [], cursor_siguiente: null };
const estadiasVacias = { items: [], cursor_siguiente: null };
const incidenciasVacias = { items: [], cursor_siguiente: null };

interface IncidenciaWire {
  id: string;
  viaje_id: string;
  tipo_interno: string;
  estado: 'en_atencion' | 'resuelta';
  abierta_en: string;
  resuelta_en: string | null;
}

/**
 * Handlers de incidencias respaldados por un store local servido por el `GET`
 * `listarIncidencias` (tracer.22). Modela el índice único parcial (una abierta
 * por viaje → 409) y la resolución append-only (agrega el cierre).
 */
function handlersIncidenciasConStore() {
  let incidencias: IncidenciaWire[] = [];
  let seq = 1;
  return [
    http.get(path('/viajes/:id/incidencias'), () =>
      HttpResponse.json({ items: [...incidencias], cursor_siguiente: null }),
    ),
    http.post(path('/viajes/:id/incidencias'), async ({ request }) => {
      const body = (await request.json()) as { tipo_interno: string };
      if (incidencias.some((i) => i.estado === 'en_atencion')) {
        return HttpResponse.json(
          { codigo: 'condicion_ya_abierta', mensaje: 'Ya abierta' },
          { status: 409 },
        );
      }
      const incidencia: IncidenciaWire = {
        id: `INC-${seq++}`,
        viaje_id: 'VJ-1',
        tipo_interno: body.tipo_interno,
        estado: 'en_atencion',
        abierta_en: '2026-10-29T10:00:00.000Z',
        resuelta_en: null,
      };
      incidencias = [...incidencias, incidencia];
      return HttpResponse.json(incidencia, { status: 201 });
    }),
    http.patch(path('/viajes/:id/incidencias/:iid'), ({ params }) => {
      const { iid } = params as { iid: string };
      incidencias = incidencias.map((i) =>
        i.id === iid ? { ...i, estado: 'resuelta', resuelta_en: '2026-10-29T11:00:00.000Z' } : i,
      );
      return HttpResponse.json(
        incidencias.find((i) => i.id === iid),
        { status: 200 },
      );
    }),
  ];
}

function entradaBitacora(texto: string, id = 'BIT-1') {
  return {
    id,
    viaje_id: 'VJ-1',
    texto,
    autor: 'Operador demo',
    ts: '2026-10-29T10:00:00.000Z',
  };
}

function renderHistorico() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return render(
    <ViajeShell id="VJ-1" seccion="historico">
      <HistoricoViaje id="VJ-1" />
    </ViajeShell>,
    { wrapper: Wrapper },
  );
}

/** Contenido del modal abierto. Los formularios de captura viven ahí. */
async function dentroDelModal() {
  return within(await screen.findByRole('dialog'));
}

/**
 * El `Select` de `@ai27-tech/ui` no es un `<select>` nativo: es un botón-trigger
 * cuyo nombre accesible es la etiqueta del campo (FormField), que abre un popup de
 * opciones. Para elegir un valor: abrir el trigger por su etiqueta y clicar la opción.
 */
async function elegirOpcion(etiqueta: string, opcion: string) {
  await userEvent.click(screen.getByRole('button', { name: etiqueta }));
  await userEvent.click(await screen.findByRole('option', { name: opcion }));
}

describe('HistoricoViaje — integración (E8-T13)', () => {
  it('registra una nota y la muestra sin alterar las previas', async () => {
    const bitacora = [entradaBitacora('Nota previa', 'BIT-1')];
    server.use(
      http.get(path('/viajes/:id/bitacora'), () =>
        HttpResponse.json({ items: [...bitacora], cursor_siguiente: null }),
      ),
      http.get(path('/viajes/:id/estadias'), () => HttpResponse.json(estadiasVacias)),
      http.get(path('/viajes/:id/incidencias'), () => HttpResponse.json(incidenciasVacias)),
      http.post(path('/viajes/:id/bitacora'), async ({ request }) => {
        const body = (await request.json()) as { texto: string };
        bitacora.push(entradaBitacora(body.texto, 'BIT-2'));
        return HttpResponse.json(entradaBitacora(body.texto, 'BIT-2'), { status: 201 });
      }),
    );
    renderHistorico();

    expect(await screen.findByText('Nota previa')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Nueva nota' }));
    const modal = await dentroDelModal();
    await userEvent.type(
      modal.getByPlaceholderText(/Describe la observación/i),
      'Nueva nota de prueba',
    );
    await userEvent.click(modal.getByRole('button', { name: 'Registrar nota' }));

    await waitFor(() => expect(screen.getByText('Nueva nota de prueba')).toBeInTheDocument());
    // La previa sigue presente: append-only, no se reescribe.
    expect(screen.getByText('Nota previa')).toBeInTheDocument();
  });

  it('pagina la bitácora y muestra las notas nuevas aunque haya más de una página', async () => {
    const entradas = [
      entradaBitacora('Nota previa 1', 'BIT-1'),
      entradaBitacora('Nota previa 2', 'BIT-2'),
      entradaBitacora('Nota previa 3', 'BIT-3'),
    ];
    server.use(
      // Páginas de dos entradas, en orden de tiempo, como sirve el servidor.
      http.get(path('/viajes/:id/bitacora'), ({ request }) => {
        const cursor = new URL(request.url).searchParams.get('cursor');
        const inicio = cursor ? Number.parseInt(cursor, 10) : 0;
        const pagina = entradas.slice(inicio, inicio + 2);
        const fin = inicio + pagina.length;
        return HttpResponse.json({
          items: pagina,
          cursor_siguiente: fin < entradas.length ? String(fin) : null,
        });
      }),
      http.get(path('/viajes/:id/estadias'), () => HttpResponse.json(estadiasVacias)),
      http.get(path('/viajes/:id/incidencias'), () => HttpResponse.json(incidenciasVacias)),
      http.post(path('/viajes/:id/bitacora'), async ({ request }) => {
        const body = (await request.json()) as { texto: string };
        const nueva = entradaBitacora(body.texto, `BIT-${entradas.length + 1}`);
        entradas.push(nueva);
        return HttpResponse.json(nueva, { status: 201 });
      }),
    );
    renderHistorico();

    // La tercera nota está en la segunda página: se carga sin acción del usuario.
    expect(await screen.findByText('Nota previa 3')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Nueva nota' }));
    const primeraNota = await dentroDelModal();
    await userEvent.type(primeraNota.getByPlaceholderText(/Describe la observación/i), 'Nota 4');
    await userEvent.click(primeraNota.getByRole('button', { name: 'Registrar nota' }));
    expect(await screen.findByText('Nota 4')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Nueva nota' }));
    const segundaNota = await dentroDelModal();
    await userEvent.type(segundaNota.getByPlaceholderText(/Describe la observación/i), 'Nota 5');
    await userEvent.click(segundaNota.getByRole('button', { name: 'Registrar nota' }));
    expect(await screen.findByText('Nota 5')).toBeInTheDocument();
    expect(screen.getByText('Nota 4')).toBeInTheDocument();
    expect(screen.getByText('Nota previa 1')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Histórico del viaje' })).toBeInTheDocument();
  });

  it('lee todas las páginas de estadías: la tercera, en la segunda página, también se ve', async () => {
    const estadias = [
      {
        id: 'EST-1',
        viaje_id: 'VJ-1',
        motivo: 'descanso',
        eje_autorizacion: 'autorizada',
        inicio: '2026-10-29T08:00:00.000Z',
        cierre: '2026-10-29T09:00:00.000Z',
      },
      {
        id: 'EST-2',
        viaje_id: 'VJ-1',
        motivo: 'combustible',
        eje_autorizacion: 'autorizada',
        inicio: '2026-10-29T10:00:00.000Z',
        cierre: '2026-10-29T10:30:00.000Z',
      },
      {
        id: 'EST-3',
        viaje_id: 'VJ-1',
        motivo: 'reten',
        eje_autorizacion: 'no_autorizada',
        inicio: '2026-10-29T11:00:00.000Z',
        cierre: null,
      },
    ];
    server.use(
      http.get(path('/viajes/:id/bitacora'), () => HttpResponse.json(bitacoraVacia)),
      http.get(path('/viajes/:id/incidencias'), () => HttpResponse.json(incidenciasVacias)),
      // Páginas de dos estadías, como sirve el servidor.
      http.get(path('/viajes/:id/estadias'), ({ request }) => {
        const cursor = new URL(request.url).searchParams.get('cursor');
        const inicio = cursor ? Number.parseInt(cursor, 10) : 0;
        const pagina = estadias.slice(inicio, inicio + 2);
        const fin = inicio + pagina.length;
        return HttpResponse.json({
          items: pagina,
          cursor_siguiente: fin < estadias.length ? String(fin) : null,
        });
      }),
    );
    renderHistorico();

    const linea = await screen.findByRole('list', { name: 'Histórico del viaje' });
    expect(await within(linea).findByText('Retén')).toBeInTheDocument();
    expect(within(linea).getByText('No autorizada')).toBeInTheDocument();
    // Solo la estadía abierta ofrece la acción de cerrar.
    expect(within(linea).getAllByRole('button', { name: 'Cerrar' })).toHaveLength(1);
  });

  it('abre y cierra una estadía, mostrando la duración derivada', async () => {
    let estadias: Array<Record<string, unknown>> = [];
    server.use(
      http.get(path('/viajes/:id/bitacora'), () => HttpResponse.json(bitacoraVacia)),
      http.get(path('/viajes/:id/incidencias'), () => HttpResponse.json(incidenciasVacias)),
      http.get(path('/viajes/:id/estadias'), () =>
        HttpResponse.json({ items: [...estadias], cursor_siguiente: null }),
      ),
      http.post(path('/viajes/:id/estadias'), async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        const estadia = {
          id: 'EST-1',
          viaje_id: 'VJ-1',
          motivo: body.motivo,
          eje_autorizacion: body.eje_autorizacion,
          inicio: '2026-10-29T10:00:00.000Z',
          cierre: null,
        };
        estadias = [estadia];
        return HttpResponse.json(estadia, { status: 201 });
      }),
      http.patch(path('/viajes/:id/estadias/:eid'), () => {
        estadias = [{ ...estadias[0]!, cierre: '2026-10-29T11:00:00.000Z' }];
        return HttpResponse.json(estadias[0], { status: 200 });
      }),
    );
    renderHistorico();

    await screen.findByText('Aún no hay registros en el histórico.');

    await userEvent.click(screen.getAllByRole('button', { name: 'Abrir estadía' })[0]!);
    // El Select de la librería es un botón-trigger + popup (no <select> nativo).
    await elegirOpcion('Motivo de la estadía', 'Descanso');
    await elegirOpcion('Eje de autorización', 'Autorizada');
    const modal = await dentroDelModal();
    await userEvent.click(modal.getByRole('button', { name: 'Abrir estadía' }));

    await waitFor(() => expect(screen.getByText(/^En curso: /)).toBeInTheDocument());
    expect(screen.queryByText(/prolongada/i)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    const confirmacion = await dentroDelModal();
    await userEvent.click(confirmacion.getByRole('button', { name: 'Cerrar estadía' }));
    // Duración derivada de 1h entre inicio y cierre.
    await waitFor(() =>
      expect(screen.getByText(/^Cierre: .+ · Duración: 1h 0m$/)).toBeInTheDocument(),
    );
    expect(screen.queryByRole('button', { name: 'Cerrar' })).not.toBeInTheDocument();
  });

  it('con una incidencia en atención, "Marcar incidencia" queda deshabilitado con su nota (H-7)', async () => {
    server.use(
      http.get(path('/viajes/:id/bitacora'), () => HttpResponse.json(bitacoraVacia)),
      http.get(path('/viajes/:id/estadias'), () => HttpResponse.json(estadiasVacias)),
      ...handlersIncidenciasConStore(),
    );
    renderHistorico();
    await screen.findByText('Aún no hay registros en el histórico.');
    expect(screen.getAllByRole('button', { name: 'Marcar incidencia' })[0]!).toBeEnabled();

    await userEvent.click(screen.getAllByRole('button', { name: 'Marcar incidencia' })[0]!);
    const modal = await dentroDelModal();
    await userEvent.type(modal.getByPlaceholderText(/Desvío de ruta/i), 'Desvío de ruta');
    await userEvent.click(modal.getByRole('button', { name: 'Marcar incidencia' }));
    await screen.findByRole('region', { name: 'Incidencias abiertas' });

    // La segunda siempre se rechazaría (409): el gesto se deshabilita y explica por qué.
    const boton = screen.getByRole('button', { name: 'Marcar incidencia' });
    expect(boton).toBeDisabled();
    expect(boton).toHaveAccessibleDescription(/Ya hay una incidencia en atención/);
    expect(screen.getByText(/Ya hay una incidencia en atención/)).toBeVisible();
  });

  it('un 409 genérico al marcar incidencia avisa "ya existe una abierta" y relee la lista (H-3)', async () => {
    // La lista en pantalla está vieja: el servidor ya tiene una abierta y responde el
    // `conflicto` genérico que hoy emite operacion -m.
    let lecturas = 0;
    server.use(
      http.get(path('/viajes/:id/bitacora'), () => HttpResponse.json(bitacoraVacia)),
      http.get(path('/viajes/:id/estadias'), () => HttpResponse.json(estadiasVacias)),
      http.get(path('/viajes/:id/incidencias'), () => {
        lecturas += 1;
        return HttpResponse.json(
          lecturas === 1
            ? incidenciasVacias
            : {
                items: [
                  {
                    id: 'INC-OTRA',
                    viaje_id: 'VJ-1',
                    tipo_interno: 'Desvío previo',
                    estado: 'en_atencion',
                    abierta_en: '2026-10-29T09:00:00.000Z',
                    resuelta_en: null,
                  },
                ],
                cursor_siguiente: null,
              },
        );
      }),
      http.post(path('/viajes/:id/incidencias'), () =>
        HttpResponse.json({ codigo: 'conflicto', mensaje: 'ya hay una abierta' }, { status: 409 }),
      ),
    );
    renderHistorico();
    await screen.findByText('Aún no hay registros en el histórico.');

    await userEvent.click(screen.getAllByRole('button', { name: 'Marcar incidencia' })[0]!);
    const modal = await dentroDelModal();
    await userEvent.type(modal.getByPlaceholderText(/Desvío de ruta/i), 'Desvío');
    await userEvent.click(modal.getByRole('button', { name: 'Marcar incidencia' }));

    expect(await screen.findByText(/Ya existe una incidencia abierta/i)).toBeInTheDocument();
    const bloque = await screen.findByRole('region', { name: 'Incidencias abiertas' });
    expect(within(bloque).getByText('Desvío previo')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Marcar incidencia' })).toBeDisabled();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('un 404 al cerrar una estadía ya cerrada avisa, relee la tabla y no navega (H-1)', async () => {
    // Otra persona ya la cerró: operacion -m responde 404, no el 409 del contrato.
    let lecturas = 0;
    const estadia = {
      id: 'EST-1',
      viaje_id: 'VJ-1',
      motivo: 'descanso',
      eje_autorizacion: 'autorizada',
      inicio: '2026-10-29T10:00:00.000Z',
      cierre: null as string | null,
    };
    server.use(
      http.get(path('/viajes/:id/bitacora'), () => HttpResponse.json(bitacoraVacia)),
      http.get(path('/viajes/:id/incidencias'), () => HttpResponse.json(incidenciasVacias)),
      http.get(path('/viajes/:id/estadias'), () => {
        lecturas += 1;
        const cierre = lecturas === 1 ? null : '2026-10-29T11:00:00.000Z';
        return HttpResponse.json({ items: [{ ...estadia, cierre }], cursor_siguiente: null });
      }),
      http.patch(path('/viajes/:id/estadias/:eid'), () =>
        HttpResponse.json({ codigo: 'no_encontrado', mensaje: 'No hay' }, { status: 404 }),
      ),
    );
    renderHistorico();

    await userEvent.click(await screen.findByRole('button', { name: 'Cerrar' }));
    const confirmacion = await dentroDelModal();
    await userEvent.click(confirmacion.getByRole('button', { name: 'Cerrar estadía' }));

    expect(await screen.findByText('La estadía ya estaba cerrada o no existe.')).toBeVisible();
    await waitFor(() => expect(screen.getByText(/^Cierre: /)).toBeInTheDocument());
    expect(screen.queryByText('Este viaje ya no está disponible.')).not.toBeInTheDocument();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('un 404 al resolver una incidencia ya resuelta avisa, relee la lista y no navega (H-2)', async () => {
    let lecturas = 0;
    const incidencia: IncidenciaWire = {
      id: 'INC-1',
      viaje_id: 'VJ-1',
      tipo_interno: 'Desvío',
      estado: 'en_atencion',
      abierta_en: '2026-10-29T10:00:00.000Z',
      resuelta_en: null,
    };
    server.use(
      http.get(path('/viajes/:id/bitacora'), () => HttpResponse.json(bitacoraVacia)),
      http.get(path('/viajes/:id/estadias'), () => HttpResponse.json(estadiasVacias)),
      http.get(path('/viajes/:id/incidencias'), () => {
        lecturas += 1;
        const actual: IncidenciaWire =
          lecturas === 1
            ? incidencia
            : { ...incidencia, estado: 'resuelta', resuelta_en: '2026-10-29T11:00:00.000Z' };
        return HttpResponse.json({ items: [actual], cursor_siguiente: null });
      }),
      http.patch(path('/viajes/:id/incidencias/:iid'), () =>
        HttpResponse.json({ codigo: 'no_encontrado', mensaje: 'No hay' }, { status: 404 }),
      ),
    );
    renderHistorico();

    await userEvent.click(await screen.findByRole('button', { name: 'Resolver incidencia' }));
    await userEvent.type(screen.getByPlaceholderText(/Describe la resolución/i), 'Ya resuelta');
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar resolución' }));

    expect(await screen.findByText('La incidencia ya fue resuelta o no existe.')).toBeVisible();
    await waitFor(() => expect(screen.getByText('Resuelta')).toBeInTheDocument());
    expect(screen.queryByText('Este viaje ya no está disponible.')).not.toBeInTheDocument();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('un Supervisor resuelve la incidencia; un Monitorista no ve el gesto', async () => {
    // Supervisor: resuelve con éxito (el cierre se agrega, no reescribe la apertura).
    rolActual = Rol.Supervisor;
    server.use(
      http.get(path('/viajes/:id/bitacora'), () => HttpResponse.json(bitacoraVacia)),
      http.get(path('/viajes/:id/estadias'), () => HttpResponse.json(estadiasVacias)),
      ...handlersIncidenciasConStore(),
    );
    renderHistorico();
    await screen.findByText('Aún no hay registros en el histórico.');
    await userEvent.click(screen.getAllByRole('button', { name: 'Marcar incidencia' })[0]!);
    const modalSupervisor = await dentroDelModal();
    await userEvent.type(modalSupervisor.getByPlaceholderText(/Desvío de ruta/i), 'Desvío');
    await userEvent.click(modalSupervisor.getByRole('button', { name: 'Marcar incidencia' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Resolver incidencia' }));
    await userEvent.type(
      screen.getByPlaceholderText(/Describe la resolución/i),
      'Ruta restablecida',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar resolución' }));
    await waitFor(() => expect(screen.getByText('Resuelta')).toBeInTheDocument());
    expect(screen.queryByRole('region', { name: 'Incidencias abiertas' })).not.toBeInTheDocument();

    cleanup();
    server.resetHandlers();

    // Monitorista: no ve el gesto de resolver (la autoridad final es el 403 del bff).
    rolActual = Rol.Monitorista;
    server.use(
      http.get(path('/viajes/:id/bitacora'), () => HttpResponse.json(bitacoraVacia)),
      http.get(path('/viajes/:id/estadias'), () => HttpResponse.json(estadiasVacias)),
      ...handlersIncidenciasConStore(),
    );
    renderHistorico();
    await screen.findByText('Aún no hay registros en el histórico.');
    await userEvent.click(screen.getAllByRole('button', { name: 'Marcar incidencia' })[0]!);
    const modalMonitorista = await dentroDelModal();
    await userEvent.type(modalMonitorista.getByPlaceholderText(/Desvío de ruta/i), 'Desvío');
    await userEvent.click(modalMonitorista.getByRole('button', { name: 'Marcar incidencia' }));
    await screen.findByRole('region', { name: 'Incidencias abiertas' });
    expect(screen.queryByRole('button', { name: 'Resolver incidencia' })).not.toBeInTheDocument();
  });

  it('lee el histórico de incidencias desde el GET al montar la vista', async () => {
    // El histórico de incidencias previas ahora SÍ es observable (tracer.22):
    // viene de listarIncidencias, no del estado de sesión.
    rolActual = Rol.Supervisor;
    server.use(
      http.get(path('/viajes/:id/bitacora'), () => HttpResponse.json(bitacoraVacia)),
      http.get(path('/viajes/:id/estadias'), () => HttpResponse.json(estadiasVacias)),
      http.get(path('/viajes/:id/incidencias'), () =>
        HttpResponse.json({
          items: [
            {
              id: 'INC-PREV',
              viaje_id: 'VJ-1',
              tipo_interno: 'Falla mecánica',
              estado: 'resuelta',
              abierta_en: '2026-10-28T08:00:00.000Z',
              resuelta_en: '2026-10-28T09:00:00.000Z',
            },
          ],
          cursor_siguiente: null,
        }),
      ),
    );
    renderHistorico();

    // Sin abrir nada en la sesión, la incidencia previa aparece en el histórico.
    expect(await screen.findByText('Falla mecánica')).toBeInTheDocument();
    expect(screen.getByText('Resuelta')).toBeInTheDocument();
  });

  it('la vista no ofrece editar ni borrar (append-only)', async () => {
    server.use(
      http.get(path('/viajes/:id/bitacora'), () =>
        HttpResponse.json({ items: [entradaBitacora('Nota sin gestos')], cursor_siguiente: null }),
      ),
      http.get(path('/viajes/:id/estadias'), () => HttpResponse.json(estadiasVacias)),
      http.get(path('/viajes/:id/incidencias'), () => HttpResponse.json(incidenciasVacias)),
    );
    renderHistorico();
    await screen.findByText('Nota sin gestos');

    expect(screen.queryByRole('button', { name: /editar/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /borrar|eliminar/i })).not.toBeInTheDocument();
  });

  it('el Breadcrumb enlaza Viajes y el detalle del viaje; la pantalla actual no es enlace', async () => {
    server.use(
      http.get(path('/viajes/:id/bitacora'), () => HttpResponse.json(bitacoraVacia)),
      http.get(path('/viajes/:id/estadias'), () => HttpResponse.json(estadiasVacias)),
      http.get(path('/viajes/:id/incidencias'), () => HttpResponse.json(incidenciasVacias)),
    );
    renderHistorico();

    const ruta = screen.getByRole('navigation', { name: 'Ruta de navegación' });
    expect(within(ruta).getByRole('link', { name: 'Viajes' })).toHaveAttribute('href', '/viajes');
    expect(within(ruta).getByRole('link', { name: 'Viaje VJ-1' })).toHaveAttribute(
      'href',
      '/viajes/VJ-1',
    );
    expect(within(ruta).queryByRole('link', { name: 'Histórico' })).not.toBeInTheDocument();
    expect(within(ruta).getByText('Histórico')).toBeInTheDocument();
  });
});

describe('HistoricoViaje — un 403 no se trata como sesión vencida', () => {
  const prohibido = () => HttpResponse.json({ codigo: 'prohibido' }, { status: 403 });

  it('un 403 al leer la bitácora avisa la falta de permiso, no la sesión', async () => {
    server.use(
      http.get(path('/viajes/:id/bitacora'), prohibido),
      http.get(path('/viajes/:id/estadias'), () => HttpResponse.json(estadiasVacias)),
      http.get(path('/viajes/:id/incidencias'), () => HttpResponse.json(incidenciasVacias)),
    );
    renderHistorico();

    expect(
      await screen.findByText('No tienes permiso para ver el histórico de este viaje.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Tu sesión no está autorizada/)).not.toBeInTheDocument();
  });

  it('un 403 al registrar una nota deja la vista y avisa con un toast de permiso', async () => {
    server.use(
      http.get(path('/viajes/:id/bitacora'), () => HttpResponse.json(bitacoraVacia)),
      http.get(path('/viajes/:id/estadias'), () => HttpResponse.json(estadiasVacias)),
      http.get(path('/viajes/:id/incidencias'), () => HttpResponse.json(incidenciasVacias)),
      http.post(path('/viajes/:id/bitacora'), prohibido),
    );
    renderHistorico();

    await userEvent.click(await screen.findByRole('button', { name: 'Nueva nota' }));
    const modal = await dentroDelModal();
    await userEvent.type(modal.getByPlaceholderText(/Describe la observación/i), 'Nota');
    await userEvent.click(modal.getByRole('button', { name: 'Registrar nota' }));

    expect(
      await screen.findByText('No tienes permiso para esta acción en este viaje.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Histórico del viaje: VJ-1')).toBeInTheDocument();
    expect(screen.queryByText(/Tu sesión no está autorizada/)).not.toBeInTheDocument();
  });

  it('un 401 sigue delegando a la sesión', async () => {
    server.use(
      http.get(path('/viajes/:id/bitacora'), () => new HttpResponse(null, { status: 401 })),
      http.get(path('/viajes/:id/estadias'), () => HttpResponse.json(estadiasVacias)),
      http.get(path('/viajes/:id/incidencias'), () => HttpResponse.json(incidenciasVacias)),
    );
    renderHistorico();

    expect(await screen.findByText(/Tu sesión no está autorizada/)).toBeInTheDocument();
  });
});

describe('HistoricoViaje — línea de tiempo', () => {
  const estadiaCerrada = {
    id: 'EST-1',
    viaje_id: 'VJ-1',
    motivo: 'combustible',
    eje_autorizacion: 'autorizada',
    inicio: '2026-10-29T09:00:00.000Z',
    cierre: '2026-10-29T09:30:00.000Z',
  };
  const incidenciaEnAtencion: IncidenciaWire = {
    id: 'INC-1',
    viaje_id: 'VJ-1',
    tipo_interno: 'Desvío de ruta',
    estado: 'en_atencion',
    abierta_en: '2026-10-29T11:00:00.000Z',
    resuelta_en: null,
  };
  const incidenciaResuelta: IncidenciaWire = {
    id: 'INC-0',
    viaje_id: 'VJ-1',
    tipo_interno: 'Falla mecánica',
    estado: 'resuelta',
    abierta_en: '2026-10-29T08:00:00.000Z',
    resuelta_en: '2026-10-29T08:30:00.000Z',
  };

  function servirMezcla() {
    server.use(
      http.get(path('/viajes/:id/bitacora'), () =>
        HttpResponse.json({
          items: [
            { ...entradaBitacora('Nota de las diez', 'BIT-1'), ts: '2026-10-29T10:00:00.000Z' },
          ],
          cursor_siguiente: null,
        }),
      ),
      http.get(path('/viajes/:id/estadias'), () =>
        HttpResponse.json({ items: [estadiaCerrada], cursor_siguiente: null }),
      ),
      http.get(path('/viajes/:id/incidencias'), () =>
        HttpResponse.json({
          items: [incidenciaEnAtencion, incidenciaResuelta],
          cursor_siguiente: null,
        }),
      ),
    );
  }

  async function puntos() {
    const linea = await screen.findByRole('list', { name: 'Histórico del viaje' });
    await within(linea).findByText('Nota de las diez');
    return within(linea).getAllByRole('listitem');
  }

  it('muestra notas, estadías e incidencias juntas, la más reciente primero', async () => {
    servirMezcla();
    renderHistorico();

    const items = await puntos();
    expect(items).toHaveLength(4);
    expect(items[0]).toHaveTextContent('Desvío de ruta');
    expect(items[1]).toHaveTextContent('Nota de las diez');
    expect(items[2]).toHaveTextContent('Combustible');
    expect(items[3]).toHaveTextContent('Falla mecánica');
  });

  it('el filtro por tipo deja solo el tipo elegido y «Limpiar filtro» vuelve a todo', async () => {
    servirMezcla();
    renderHistorico();
    await puntos();

    await elegirOpcion('Todos los tipos', 'Notas');
    const linea = screen.getByRole('list', { name: 'Histórico del viaje' });
    expect(within(linea).getAllByRole('listitem')).toHaveLength(1);
    expect(within(linea).getByText('Nota de las diez')).toBeInTheDocument();

    await elegirOpcion('Notas', 'Estadías');
    expect(
      within(screen.getByRole('list', { name: 'Histórico del viaje' })).getAllByRole('listitem'),
    ).toHaveLength(1);
    expect(screen.getByText('Combustible')).toBeInTheDocument();
    expect(screen.queryByText('Nota de las diez')).not.toBeInTheDocument();
  });

  it('con filtro activo y sin resultados muestra «Sin resultados» y «Limpiar filtro»', async () => {
    server.use(
      http.get(path('/viajes/:id/bitacora'), () =>
        HttpResponse.json({ items: [entradaBitacora('Solo una nota')], cursor_siguiente: null }),
      ),
      http.get(path('/viajes/:id/estadias'), () => HttpResponse.json(estadiasVacias)),
      http.get(path('/viajes/:id/incidencias'), () => HttpResponse.json(incidenciasVacias)),
    );
    renderHistorico();
    await screen.findByText('Solo una nota');

    await elegirOpcion('Todos los tipos', 'Incidencias');
    expect(await screen.findByText('Sin resultados')).toBeInTheDocument();
    expect(screen.queryByText('Aún no hay registros en el histórico.')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Limpiar filtro' }));
    expect(await screen.findByText('Solo una nota')).toBeInTheDocument();
    expect(screen.queryByText('Sin resultados')).not.toBeInTheDocument();
  });

  it('cada incidencia en atención tiene un solo «Resolver incidencia», fuera de la línea', async () => {
    rolActual = Rol.Supervisor;
    servirMezcla();
    renderHistorico();
    await puntos();

    const bloque = screen.getByRole('region', { name: 'Incidencias abiertas' });
    expect(within(bloque).getByText('Desvío de ruta')).toBeInTheDocument();
    expect(within(bloque).queryByText('Falla mecánica')).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Resolver incidencia' })).toHaveLength(1);
    expect(
      within(screen.getByRole('list', { name: 'Histórico del viaje' })).queryByRole('button', {
        name: 'Resolver incidencia',
      }),
    ).not.toBeInTheDocument();
  });

  it('un segundo clic en «Resolver incidencia» no abre el modal dos veces', async () => {
    rolActual = Rol.Supervisor;
    servirMezcla();
    renderHistorico();
    await puntos();

    await userEvent.dblClick(screen.getByRole('button', { name: 'Resolver incidencia' }));
    expect(await screen.findAllByRole('dialog', { name: 'Resolver incidencia' })).toHaveLength(1);
  });
});
