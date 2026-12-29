import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, screen, waitFor, within } from '@testing-library/react';
import { render } from '../helpers/renderConQuery';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import type { ReactNode } from 'react';
import { BandejaEmergencias } from '@/features/emergencias/BandejaEmergencias';
import { EmergenciaShell } from '@/features/emergencias/EmergenciaShell';
import { ResumenEmergencia } from '@/features/emergencias/ResumenEmergencia';
import { DURACION_AVISO_MS } from '@/lib/avisos';
import { API_PREFIX } from '@/lib/constants';

const sesion = vi.hoisted(() => ({
  value: { usuario: { id: 'sujeto-reaccion', rol: 'reaccion' } },
}));
const navegar = vi.hoisted(() => vi.fn());

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({
    sesion: { accessToken: 'token-de-prueba' },
    usuario: sesion.value.usuario,
  }),
}));
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navegar,
  Link: ({
    children,
    to,
    params,
    ...resto
  }: {
    children?: ReactNode;
    to?: string;
    params?: unknown;
  }) => (
    <a href={to} data-params={JSON.stringify(params)} {...resto}>
      {children}
    </a>
  ),
}));

const path = (segmento: string) => `${API_PREFIX}${segmento}`;

/** Monta el cascarón del caso con su sección «Detalle», como la ruta /emergencias/$id. */
function DetalleEmergencia() {
  return (
    <EmergenciaShell id="em-1" seccion="detalle">
      <ResumenEmergencia />
    </EmergenciaShell>
  );
}
const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  navegar.mockReset();
});
afterAll(() => server.close());

function caso(sobrescribe: Record<string, unknown> = {}) {
  return {
    id: 'em-1',
    estado: 'abierta',
    origen: 'cliente',
    version_reclamo: 1,
    reclamo_activo: null,
    activada_en: '2026-11-04T08:00:00Z',
    ...sobrescribe,
  };
}

function detalle(c: Record<string, unknown>) {
  return {
    caso: c,
    viaje: {
      cliente_nombre: 'Cliente de prueba',
      estado: 'EN_TRANSITO',
      origen: 'Origen de prueba',
      destinos: [{ nombre: 'Destino de prueba' }],
      escolta: [],
    },
  };
}

/** Sirve la bandeja, el detalle y las notas de un caso. */
function servirCaso(c: Record<string, unknown>) {
  server.use(
    http.get(path('/panel/emergencias'), () =>
      HttpResponse.json({ items: [c], cursor_siguiente: null }),
    ),
    http.get(path('/panel/emergencias/:eid'), () => HttpResponse.json(detalle(c))),
    http.get(path('/panel/emergencias/:eid/notas'), () =>
      HttpResponse.json({ items: [], cursor_siguiente: null }),
    ),
  );
}

function usuario(rol: string, id = 'sujeto-reaccion') {
  sesion.value = { usuario: { id, rol } };
}

describe('bandeja de Reacción: visibilidad y gestos por rol', () => {
  beforeEach(() => usuario('reaccion'));

  it('muestra los casos y oculta los cerrados aunque el servidor los envíe', async () => {
    server.use(
      http.get(path('/panel/emergencias'), () =>
        HttpResponse.json({
          items: [caso({ id: 'em-1' }), caso({ id: 'em-2', estado: 'cerrada' })],
          cursor_siguiente: null,
        }),
      ),
    );
    render(<BandejaEmergencias />);
    expect(await screen.findByRole('row', { name: /Abierta/ })).toBeInTheDocument();
    expect(screen.getAllByRole('row', { name: /Abierta|Cerrada/ })).toHaveLength(1);
  });

  it('conserva el orden del servidor, el más antiguo primero', async () => {
    server.use(
      http.get(path('/panel/emergencias'), () =>
        HttpResponse.json({
          items: [
            caso({ id: 'em-b', activada_en: '2026-11-04T06:00:00Z' }),
            caso({ id: 'em-c', activada_en: '2026-11-04T07:00:00Z' }),
            caso({ id: 'em-a', activada_en: '2026-11-04T08:00:00Z' }),
          ],
          cursor_siguiente: null,
        }),
      ),
    );
    render(<BandejaEmergencias />);
    const enlaces = await screen.findAllByRole('link', { name: /Detalles de la emergencia/ });
    expect(enlaces.map((enlace) => JSON.parse(enlace.dataset.params ?? '{}').id)).toEqual([
      'em-b',
      'em-c',
      'em-a',
    ]);
  });

  it('conserva el contador en el título completo y no restaura el título anterior al salir', async () => {
    document.title = 'Título previo';
    server.use(
      http.get(path('/panel/emergencias'), () =>
        HttpResponse.json({
          items: [caso({ id: 'em-1' }), caso({ id: 'em-2' })],
          cursor_siguiente: null,
        }),
      ),
    );

    const view = render(<BandejaEmergencias />);
    await waitFor(() => expect(document.title).toBe('(2) Emergencias · AI27 · Panel interno'));

    view.unmount();
    expect(document.title).toBe('(2) Emergencias · AI27 · Panel interno');
  });

  it('una emergencia abierta sin responsable ofrece Reclamar', async () => {
    servirCaso(caso());
    render(<DetalleEmergencia />);
    expect(await screen.findByRole('button', { name: 'Reclamar' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Resolver' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cerrar emergencia' })).not.toBeInTheDocument();
  });

  it('Reclamar envía la version_reclamo del caso (P1)', async () => {
    let cuerpo: unknown;
    servirCaso(caso({ version_reclamo: 5 }));
    server.use(
      http.post(path('/panel/emergencias/:eid/reclamos'), async ({ request }) => {
        cuerpo = await request.json();
        return HttpResponse.json({ id: 'rc', version: 6 }, { status: 201 });
      }),
    );
    render(<DetalleEmergencia />);
    await userEvent.click(await screen.findByRole('button', { name: 'Reclamar' }));
    await waitFor(() => expect(cuerpo).toEqual({ version_esperada: 5 }));
  });

  it('un reclamo con versión obsoleta (409) muestra aviso y no reintenta', async () => {
    servirCaso(caso());
    let intentos = 0;
    server.use(
      http.post(path('/panel/emergencias/:eid/reclamos'), () => {
        intentos += 1;
        return HttpResponse.json({ codigo: 'conflicto_version_reclamo' }, { status: 409 });
      }),
    );
    render(<DetalleEmergencia />);
    await userEvent.click(await screen.findByRole('button', { name: 'Reclamar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('El caso cambió');
    expect(intentos).toBe(1);
  });

  it('resolver con responsable envía la versión del reclamo y la nota recortada (P1, P4)', async () => {
    let cuerpo: unknown;
    servirCaso(
      caso({
        estado: 'en_atencion',
        version_reclamo: 3,
        reclamo_activo: {
          id: 'rc-1',
          conversacion_id: 'em-1',
          responsable_id: 'sujeto-reaccion',
          version: 4,
          abierto_en: '2026-11-04T08:01:00Z',
        },
      }),
    );
    server.use(
      http.post(path('/panel/emergencias/:eid/resolucion'), async ({ request }) => {
        cuerpo = await request.json();
        return HttpResponse.json({ id: 'em-1', estado: 'resuelta' });
      }),
    );
    render(<DetalleEmergencia />);
    await userEvent.click(await screen.findByRole('button', { name: 'Resolver' }));
    const dialogo = await screen.findByRole('dialog');
    const nota = within(dialogo).getByLabelText(/Nota de resolución/);
    const confirmar = within(dialogo).getByRole('button', { name: 'Resolver' });
    expect(confirmar).toBeDisabled();
    await userEvent.type(nota, '  Unidad liberada  ');
    await userEvent.click(confirmar);
    await waitFor(() => expect(cuerpo).toEqual({ version_esperada: 4, nota: 'Unidad liberada' }));
  });

  it('resolver con 400 conserva la nota escrita', async () => {
    servirCaso(
      caso({
        estado: 'en_atencion',
        reclamo_activo: {
          id: 'rc-1',
          conversacion_id: 'em-1',
          responsable_id: 'sujeto-reaccion',
          version: 4,
          abierto_en: '2026-11-04T08:01:00Z',
        },
      }),
    );
    server.use(
      http.post(path('/panel/emergencias/:eid/resolucion'), () =>
        HttpResponse.json({ codigo: 'solicitud_invalida' }, { status: 400 }),
      ),
    );
    render(<DetalleEmergencia />);
    await userEvent.click(await screen.findByRole('button', { name: 'Resolver' }));
    const dialogo = await screen.findByRole('dialog');
    await userEvent.type(
      within(dialogo).getByLabelText(/Nota de resolución/),
      'Nota que debe conservarse',
    );
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Resolver' }));
    const mensaje = await within(dialogo).findByText(/No se pudo resolver/);
    const campo = within(dialogo).getByLabelText(/Nota de resolución/);
    expect(campo).toHaveValue('Nota que debe conservarse');
    expect(campo.getAttribute('aria-describedby')?.split(' ')).toContain(mensaje.id);
  });

  it('no muestra ubicación, viaje_id, cliente_id, actor_real ni enlaces al viaje (P5)', async () => {
    servirCaso(caso());
    const { container } = render(<DetalleEmergencia />);
    await screen.findByRole('button', { name: 'Reclamar' });
    const texto = container.textContent ?? '';
    for (const prohibido of ['ubicación', 'Ubicación', 'viaje_id', 'cliente_id', 'actor_real']) {
      expect(texto).not.toContain(prohibido);
    }
    expect(container.querySelectorAll('a[href*="/viajes"]')).toHaveLength(0);
  });

  it('no ofrece transferir ni notas del monitoreo a Reacción', async () => {
    servirCaso(caso({ estado: 'resuelta' }));
    const { container } = render(<DetalleEmergencia />);
    await screen.findByText('Datos del servicio');
    expect(container.textContent).not.toMatch(/Transferir/);
    expect(screen.queryByLabelText(/^Nota \(1 a/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cerrar emergencia' })).not.toBeInTheDocument();
  });

  it('403 en la bandeja muestra acceso denegado', async () => {
    server.use(
      http.get(path('/panel/emergencias'), () =>
        HttpResponse.json({ codigo: 'prohibido' }, { status: 403 }),
      ),
    );
    render(<BandejaEmergencias />);
    expect(await screen.findByRole('alert')).toHaveTextContent('No tienes acceso');
  });
});

// 11.6 (DEC-148 #77, DT-28): el destino sería el `sub` del destinatario y el panel no lo conoce;
// un id de sujeto responde 409 destino_invalido_en_viaje. No hay selector ni botón, ni siquiera
// para quien tiene la capacidad de transferir (REA, SUP, COO), y el responsable no se nombra.
describe('emergencias: sin transferir ni nombre del responsable (11.6)', () => {
  const SUB_AJENO = 'sub-del-responsable-ajeno';
  it.each([
    ['reaccion', 'sujeto-reaccion'],
    ['supervisor', 'sujeto-supervisor'],
    ['coordinador', 'sujeto-coordinador'],
  ])('%s no ve transferir ni a quién pertenece el reclamo', async (rol, id) => {
    usuario(rol, id);
    const peticiones: string[] = [];
    const registrar = ({ request }: { request: Request }) => {
      peticiones.push(`${request.method} ${new URL(request.url).pathname}`);
    };
    server.events.on('request:start', registrar);
    servirCaso(
      caso({
        estado: 'en_atencion',
        reclamo_activo: {
          id: 'rc-1',
          conversacion_id: 'em-1',
          responsable_id: SUB_AJENO,
          version: 2,
          abierto_en: '2026-11-04T08:01:00Z',
        },
      }),
    );
    const { container } = render(<DetalleEmergencia />);
    await screen.findByText('Datos del servicio');

    expect(container.textContent).not.toMatch(/transferi/i);
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(document.querySelector('select')).toBeNull();
    expect(container.textContent).not.toContain(SUB_AJENO);
    expect(peticiones.some((p) => p.includes('/sujetos') || p.includes('/transferencia'))).toBe(
      false,
    );
    server.events.removeListener('request:start', registrar);
  });
});

describe('bandeja de emergencias: supervisor consulta y cierra', () => {
  beforeEach(() => usuario('supervisor', 'sujeto-supervisor'));

  it('no ofrece reclamar ni resolver, pero sí devolver y cerrar', async () => {
    servirCaso(
      caso({
        estado: 'resuelta',
        reclamo_activo: {
          id: 'rc-1',
          conversacion_id: 'em-1',
          responsable_id: 'otro',
          version: 2,
          abierto_en: '2026-11-04T08:01:00Z',
        },
      }),
    );
    render(<DetalleEmergencia />);
    // Con el caso cargado ya hay botón de cierre (el esqueleto de carga también dice 'Datos del servicio').
    expect(
      (await screen.findAllByRole('button', { name: 'Cerrar emergencia' })).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: 'Reclamar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Resolver' })).not.toBeInTheDocument();
  });

  it('cerrar desde la bandeja navega sin el caso en la búsqueda', async () => {
    servirCaso(caso({ estado: 'resuelta' }));
    server.use(
      http.post(path('/panel/emergencias/:eid/cierre'), () =>
        HttpResponse.json({ id: 'em-1', estado: 'cerrada' }),
      ),
    );
    render(<DetalleEmergencia />);
    await userEvent.click(await screen.findByRole('button', { name: 'Cerrar emergencia' }));
    const dialogo = await screen.findByRole('dialog');
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cerrar emergencia' }));
    await waitFor(() => expect(navegar).toHaveBeenCalledWith({ to: '/emergencias' }));
  });
});

describe('bandeja de emergencias: vacía, detalle y gestos de devolución', () => {
  it('bandeja vacía muestra el estado vacío', async () => {
    usuario('reaccion');
    server.use(
      http.get(path('/panel/emergencias'), () =>
        HttpResponse.json({ items: [], cursor_siguiente: null }),
      ),
    );
    render(<BandejaEmergencias />);
    expect(await screen.findByText('No hay emergencias activas.')).toBeInTheDocument();
  });

  it('detalle con escolta muestra custodios y teléfono, o aviso si no hay teléfono', async () => {
    usuario('reaccion');
    servirCaso(caso());
    server.use(
      http.get(path('/panel/emergencias/:eid'), () =>
        HttpResponse.json({
          caso: caso(),
          viaje: {
            cliente_nombre: 'Cliente',
            estado: 'EN_TRANSITO',
            origen: 'O',
            destinos: [],
            escolta: [
              {
                tipo: 'patrulla',
                custodios: [{ nombre: 'Ana', telefono: '+52 811 000 0001' }, { nombre: 'Luis' }],
              },
            ],
          },
        }),
      ),
    );
    render(<DetalleEmergencia />);
    expect(await screen.findByText('+52 811 000 0001')).toBeInTheDocument();
    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(screen.getByText('Luis')).toBeInTheDocument();
    expect(screen.getByText('Sin teléfono registrado')).toBeInTheDocument();
  });

  it('devolver al pool libera con la versión del reclamo activo', async () => {
    usuario('reaccion', 'sujeto-reaccion');
    servirCaso(
      caso({
        estado: 'en_atencion',
        reclamo_activo: {
          id: 'rc-7',
          conversacion_id: 'em-1',
          responsable_id: 'sujeto-reaccion',
          version: 9,
          abierto_en: '2026-11-04T08:01:00Z',
        },
      }),
    );
    let version: string | null = null;
    server.use(
      http.delete(path('/panel/emergencias/:eid/reclamos/:rid'), ({ request }) => {
        version = new URL(request.url).searchParams.get('version_esperada');
        return new HttpResponse(null, { status: 204 });
      }),
    );
    render(<DetalleEmergencia />);
    await userEvent.click(await screen.findByRole('button', { name: 'Devolver al pool' }));
    const dialogo = await screen.findByRole('dialog');
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Devolver al pool' }));
    await waitFor(() => expect(version).toBe('9'));
  });

  it('resolver como no responsable (403) muestra aviso de acción no permitida', async () => {
    usuario('reaccion', 'sujeto-reaccion');
    servirCaso(
      caso({
        estado: 'en_atencion',
        reclamo_activo: {
          id: 'rc-1',
          conversacion_id: 'em-1',
          responsable_id: 'sujeto-reaccion',
          version: 4,
          abierto_en: '2026-11-04T08:01:00Z',
        },
      }),
    );
    server.use(
      http.post(path('/panel/emergencias/:eid/resolucion'), () =>
        HttpResponse.json({ codigo: 'prohibido' }, { status: 403 }),
      ),
    );
    render(<DetalleEmergencia />);
    await userEvent.click(await screen.findByRole('button', { name: 'Resolver' }));
    const dialogo = await screen.findByRole('dialog');
    await userEvent.type(within(dialogo).getByLabelText(/Nota de resolución/), 'Nota');
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Resolver' }));
    expect(await within(dialogo).findByText(/No se pudo resolver/)).toBeInTheDocument();
    expect(
      await screen.findByText('No puedes realizar esta acción sobre la emergencia.'),
    ).toBeInTheDocument();
  });

  it('cerrar con 409 emergencia_cerrada recarga el caso y no navega', async () => {
    usuario('supervisor', 'sujeto-supervisor');
    servirCaso(caso({ estado: 'resuelta' }));
    server.use(
      http.post(path('/panel/emergencias/:eid/cierre'), () =>
        HttpResponse.json({ codigo: 'emergencia_cerrada' }, { status: 409 }),
      ),
    );
    render(<DetalleEmergencia />);
    await userEvent.click(await screen.findByRole('button', { name: 'Cerrar emergencia' }));
    const dialogo = await screen.findByRole('dialog');
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cerrar emergencia' }));
    expect(await screen.findByText('La emergencia ya está cerrada.')).toBeInTheDocument();
    expect(navegar).not.toHaveBeenCalled();
  });
});

describe('cierre de criterios: destinos, avisos y reintento', () => {
  beforeEach(() => usuario('reaccion', 'sujeto-reaccion'));

  it('muestra fecha de cita y arribo de cada destino (4.2)', async () => {
    const c = caso();
    servirCaso(c);
    server.use(
      http.get(path('/panel/emergencias/:eid'), () =>
        HttpResponse.json({
          caso: c,
          viaje: {
            cliente_nombre: 'Cliente',
            estado: 'EN_TRANSITO',
            origen: 'O',
            destinos: [
              { nombre: 'Saltillo', fecha_cita: '2026-11-04T10:00:00Z', arribo: true },
              { nombre: 'Monterrey' },
            ],
            escolta: [],
          },
        }),
      ),
    );
    render(<DetalleEmergencia />);
    const filaSaltillo = (await screen.findByText('Saltillo')).closest('div')!.parentElement!;
    expect(filaSaltillo).toHaveTextContent('Arribó');
    const filaMonterrey = screen.getByText('Monterrey').closest('div')!.parentElement!;
    expect(filaMonterrey).toHaveTextContent('Sin fecha de cita');
    expect(filaMonterrey).toHaveTextContent('Sin arribo');
  });

  it('reclamar con éxito muestra aviso de éxito (11.4)', async () => {
    servirCaso(caso());
    server.use(
      http.post(path('/panel/emergencias/:eid/reclamos'), () =>
        HttpResponse.json({ id: 'rc', version: 2 }, { status: 201 }),
      ),
    );
    render(<DetalleEmergencia />);
    await userEvent.click(await screen.findByRole('button', { name: 'Reclamar' }));
    expect(await screen.findByText('Caso reclamado. Ya eres su responsable.')).toBeInTheDocument();
    expect(screen.queryByText('Los cambios ya están aplicados.')).not.toBeInTheDocument();
  });

  it('el aviso de éxito se cierra solo a los 4 s', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      servirCaso(caso());
      server.use(
        http.post(path('/panel/emergencias/:eid/reclamos'), () =>
          HttpResponse.json({ id: 'rc', version: 2 }, { status: 201 }),
        ),
      );
      const usuarioEvento = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(<DetalleEmergencia />);
      await usuarioEvento.click(await screen.findByRole('button', { name: 'Reclamar' }));
      expect(
        await screen.findByText('Caso reclamado. Ya eres su responsable.'),
      ).toBeInTheDocument();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(DURACION_AVISO_MS);
      });
      expect(screen.queryByText('Caso reclamado. Ya eres su responsable.')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('muestra el tipo de servicio con su etiqueta, no con el código', async () => {
    const c = caso();
    servirCaso(c);
    server.use(
      http.get(path('/panel/emergencias/:eid'), () =>
        HttpResponse.json({
          caso: c,
          viaje: { ...detalle(c).viaje, tipo_servicio: 'foraneo' },
        }),
      ),
    );
    render(<DetalleEmergencia />);
    expect(await screen.findByText('Foráneo')).toBeInTheDocument();
    expect(screen.queryByText('foraneo')).not.toBeInTheDocument();
  });

  it('un error al cargar el detalle ofrece Reintentar (11.2)', async () => {
    const c = caso();
    let lecturas = 0;
    server.use(
      http.get(path('/panel/emergencias'), () =>
        HttpResponse.json({ items: [c], cursor_siguiente: null }),
      ),
      http.get(path('/panel/emergencias/:eid/notas'), () =>
        HttpResponse.json({ items: [], cursor_siguiente: null }),
      ),
      http.get(path('/panel/emergencias/:eid'), () => {
        lecturas += 1;
        // Primer intento falla; el reintento responde bien.
        if (lecturas === 1) return HttpResponse.json({}, { status: 500 });
        return HttpResponse.json(detalle(c));
      }),
    );
    render(<DetalleEmergencia />);
    await userEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByRole('button', { name: 'Reclamar' })).toBeInTheDocument();
  });
});

describe('mejoras de la vista de Reacción', () => {
  beforeEach(() => usuario('reaccion', 'sujeto-reaccion'));

  it('el teléfono del custodio es un enlace para llamar', async () => {
    servirCaso(caso());
    server.use(
      http.get(path('/panel/emergencias/:eid'), () =>
        HttpResponse.json({
          caso: caso(),
          viaje: {
            cliente_nombre: 'Cliente',
            estado: 'EN_TRANSITO',
            origen: 'O',
            destinos: [],
            escolta: [
              { tipo: 'patrulla', custodios: [{ nombre: 'Ana', telefono: '+52 (811) 000-0001' }] },
            ],
          },
        }),
      ),
    );
    render(<DetalleEmergencia />);
    const enlace = await screen.findByRole('link', { name: 'Llamar a Ana' });
    expect(enlace).toHaveAttribute('href', 'tel:+528110000001');
  });

  it('avisa de los casos que el usuario tiene en atención y enlaza al primero', async () => {
    server.use(
      http.get(path('/panel/emergencias'), () =>
        HttpResponse.json({
          items: [
            caso({
              id: 'em-9',
              estado: 'en_atencion',
              reclamo_activo: {
                id: 'rc-9',
                conversacion_id: 'em-9',
                responsable_id: 'sujeto-reaccion',
                version: 2,
                abierto_en: '2026-11-04T08:01:00Z',
              },
            }),
            caso({ id: 'em-1' }),
          ],
          cursor_siguiente: null,
        }),
      ),
    );
    render(<BandejaEmergencias />);
    expect(await screen.findByText('Tienes 1 en atención')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Abrir la emergencia/ })).toHaveAttribute(
      'href',
      '/emergencias/$id',
    );
  });
});
