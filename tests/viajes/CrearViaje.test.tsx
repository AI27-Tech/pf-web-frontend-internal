/*
 * CrearViaje — formulario de creación por Operación (E8-T11).
 *
 * Replica el formulario de solicitud del portal del cliente (Ruta, Servicio, Fecha y hora,
 * vista previa), más lo propio de Operación: selector de cliente y roster. Se afirma el
 * comportamiento, no el detalle de implementación:
 *   - El envío queda deshabilitado mientras falte un obligatorio.
 *   - Los destinos intermedios se agregan con el interruptor; el destino final cierra la ruta.
 *   - El envío arma `[...intermedios, destinoFinal]`, el tipo de servicio y el instante UTC.
 *   - Un segundo clic con el envío en vuelo no reenvía.
 */
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GuardaCaptura } from '@/app/shell/GuardaCaptura';
import { CrearViaje } from '@/features/viajes/crear/CrearViaje';
import { tokenStore } from '@/lib/api/tokenStore';
import { tomarAvisoPendiente } from '@/lib/avisos/avisoPendiente';
import { parseSesion } from '@/lib/contracts';
import { createSessionWire } from '@/mocks/data';

const mocks = vi.hoisted(() => ({
  crear: vi.fn(),
  logout: vi.fn(),
  navigate: vi.fn(),
  /** Con true, `useNavigate` es el del router real (prueba de la redirección con la guarda). */
  routerReal: false,
  hook: {
    clientes: [{ id: 'CLI-1', nombre: 'Cliente Uno', estado: 'activo' }],
    cargandoClientes: false,
    errorClientes: null,
    reintentarClientes: vi.fn(),
    unidades: [],
    cargandoUnidades: false,
    errorUnidades: null,
    reintentarUnidades: vi.fn(),
    enviando: false,
    crear: vi.fn(),
  },
}));

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({
    usuario: { id: 'usr-demo-1', rol: 'jefe_operativo', audiencia: 'Interno' },
    sesion: { accessToken: 'token' },
    logout: mocks.logout,
  }),
}));

vi.mock('@/features/viajes/crear/useCrearViaje', () => ({
  useCrearViaje: () => ({ ...mocks.hook, crear: mocks.crear }),
}));

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const real = await importOriginal<typeof import('@tanstack/react-router')>();
  return {
    ...real,
    useNavigate: () => (mocks.routerReal ? real.useNavigate() : mocks.navigate),
    Link: ({ to, children, ...props }: { to: string; children?: ReactNode }) => (
      <a href={to} {...props}>
        {children}
      </a>
    ),
  };
});

type Usuario = ReturnType<typeof userEvent.setup>;

/** Como se captura la fecha (`DD/MM/AAAA`) y la hora (`HHmm` + AM) en los campos de la librería. */
const FECHA_TEXTO = '20/11/2026';
const HORA_DIGITOS = '0930';
// 09:30 en `America/Mexico_City` (UTC−6 en noviembre, DEC-156 #6). Literal a propósito: calcularlo
// con `new Date(2026, 10, 20, …)` usaría la zona del navegador, que en la suite es otra.
const FECHA_HORA_UTC = '2026-11-20T15:30:00.000Z';

/** Campo del número de envío del destino final; el de los intermedios nombra su destino. */
const NUMERO_ENVIO_FINAL = /^Número de envío\s*(\(opcional\))?$/;

const botonConfirmar = (): HTMLButtonElement =>
  screen.getByRole('button', { name: 'Confirmar creación' });

/** Abre el `Select` por su etiqueta y elige la opción por su texto. */
async function elegirOpcion(user: Usuario, etiqueta: string, opcion: string): Promise<void> {
  await user.click(screen.getByRole('button', { name: etiqueta }));
  await user.click(screen.getByRole('option', { name: opcion }));
}

async function elegirCliente(user: Usuario): Promise<void> {
  await user.click(screen.getByRole('combobox', { name: 'Cliente' }));
  await user.click(screen.getByText('Cliente Uno'));
}

/** Escribe la fecha como `DD/MM/AAAA` y sale del campo para confirmarla. */
async function escribirFecha(user: Usuario, texto: string): Promise<void> {
  const campo = screen.getByLabelText(/Fecha del servicio/);
  await user.click(campo);
  await user.type(campo, texto);
  await user.tab();
}

/** Escribe la hora por segmentos: `0930` y el período (`a` o `p`) del formato de 12 horas. */
async function escribirHora(user: Usuario, digitos: string, periodo: 'a' | 'p'): Promise<void> {
  await user.click(screen.getByRole('textbox', { name: 'Horas' }));
  await user.keyboard(digitos + periodo);
}

/** Completa todos los obligatorios con una ruta de un solo destino. */
async function completarFormulario(user: Usuario): Promise<void> {
  await elegirCliente(user);
  await user.type(screen.getByRole('textbox', { name: 'Origen' }), 'Origen 1');
  await user.type(screen.getByRole('textbox', { name: 'Destino final' }), 'Destino final 1');
  await elegirOpcion(user, 'Tipo de escolta', 'Patrulla');
  await escribirFecha(user, FECHA_TEXTO);
  await escribirHora(user, HORA_DIGITOS, 'a');
}

describe('CrearViaje', () => {
  it('deshabilita la creación mientras falte cualquier obligatorio y la habilita con todos', async () => {
    const user = userEvent.setup();
    mocks.crear.mockReset();
    render(<CrearViaje />);

    expect(botonConfirmar()).toBeDisabled();

    await elegirCliente(user);
    await user.type(screen.getByRole('textbox', { name: 'Origen' }), 'Origen 1');
    expect(botonConfirmar()).toBeDisabled(); // falta el destino final

    await user.type(screen.getByRole('textbox', { name: 'Destino final' }), 'Destino final 1');
    expect(botonConfirmar()).toBeDisabled(); // falta el tipo de escolta

    await elegirOpcion(user, 'Tipo de escolta', 'Patrulla');
    expect(botonConfirmar()).toBeDisabled(); // faltan fecha y hora

    await escribirFecha(user, FECHA_TEXTO);
    expect(botonConfirmar()).toBeDisabled(); // falta la hora
    expect(screen.getByText('Indica también la hora.')).toBeInTheDocument();

    await escribirHora(user, HORA_DIGITOS, 'a');
    expect(botonConfirmar()).toBeEnabled();
    expect(mocks.crear).not.toHaveBeenCalled();
  });

  it('no permite crear sin cliente aunque lo demás esté completo', async () => {
    const user = userEvent.setup();
    mocks.crear.mockReset();
    render(<CrearViaje />);

    await user.type(screen.getByRole('textbox', { name: 'Origen' }), 'Origen 1');
    await user.type(screen.getByRole('textbox', { name: 'Destino final' }), 'Destino final 1');
    await elegirOpcion(user, 'Tipo de escolta', 'Patrulla');
    await escribirFecha(user, FECHA_TEXTO);
    await escribirHora(user, HORA_DIGITOS, 'a');

    expect(botonConfirmar()).toBeDisabled();
  });

  it('envía la ruta con el destino final al último, el tipo de servicio y el instante UTC', async () => {
    const user = userEvent.setup();
    mocks.crear.mockResolvedValue({
      tipo: 'aprobado',
      viaje: { id: 'VJ-1', estado: 'APROBADO', origen: 'Origen 1' },
    });
    render(<CrearViaje />);

    await elegirCliente(user);
    await user.type(screen.getByRole('textbox', { name: 'Origen' }), 'Origen 1');
    await user.click(screen.getByLabelText('Seguimiento con múltiples destinos'));
    await user.type(screen.getByRole('textbox', { name: 'Destino 1' }), 'Destino 1');
    await user.click(screen.getByRole('button', { name: 'Agregar otro destino' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Número de envío del destino 1 (opcional)' }),
      'ENV-1',
    );
    await user.type(screen.getByRole('textbox', { name: 'Destino 2' }), 'Destino 2');
    await user.type(screen.getByRole('textbox', { name: 'Destino final' }), 'Destino final 1');
    await user.type(screen.getByRole('textbox', { name: NUMERO_ENVIO_FINAL }), 'ENV-F');
    await elegirOpcion(user, 'Tipo de servicio', 'Foráneo');
    await elegirOpcion(user, 'Tipo de escolta', 'Moto');
    await escribirFecha(user, FECHA_TEXTO);
    await escribirHora(user, HORA_DIGITOS, 'a');
    await user.click(botonConfirmar());

    expect(mocks.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        clienteId: 'CLI-1',
        origen: 'Origen 1',
        destinos: [
          { nombre: 'Destino 1', numeroEnvio: 'ENV-1' },
          { nombre: 'Destino 2', numeroEnvio: '' },
          { nombre: 'Destino final 1', numeroEnvio: 'ENV-F' },
        ],
        fechaHora: FECHA_HORA_UTC,
        tipoServicio: 'foraneo',
      }),
    );
  });

  it('muestra la ruta Viajes > Crear viaje con enlace de regreso a la bandeja', () => {
    render(<CrearViaje />);

    const ruta = screen.getByRole('navigation', { name: /ruta|breadcrumb/i });
    expect(screen.getByRole('link', { name: 'Viajes' })).toHaveAttribute('href', '/viajes');
    expect(ruta).toHaveTextContent('Crear viaje');
  });

  it('al apagar el interruptor descarta los destinos intermedios', async () => {
    const user = userEvent.setup();
    render(<CrearViaje />);

    const interruptor = screen.getByLabelText('Seguimiento con múltiples destinos');
    await user.click(interruptor);
    expect(screen.getByRole('textbox', { name: 'Destino 1' })).toBeInTheDocument();

    await user.click(interruptor);
    expect(screen.queryByRole('textbox', { name: 'Destino 1' })).not.toBeInTheDocument();
  });

  it('ignora una segunda confirmación mientras la secuencia sigue pendiente', async () => {
    const user = userEvent.setup();
    let resolver: ((resultado: unknown) => void) | undefined;
    mocks.crear.mockReset();
    mocks.crear.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolver = resolve;
        }),
    );
    render(<CrearViaje />);

    await completarFormulario(user);

    const confirmar = botonConfirmar();
    const primera = user.click(confirmar);
    const segunda = user.click(confirmar);
    await Promise.all([primera, segunda]);

    expect(mocks.crear).toHaveBeenCalledOnce();
    resolver?.({
      tipo: 'aprobado',
      viaje: { id: 'VJ-1', estado: 'APROBADO', origen: 'Origen 1' },
    });
  });
});

describe('CrearViaje · roster de la escolta', () => {
  it('solo ofrece unidades activas y marca el préstamo según el cliente elegido', async () => {
    const user = userEvent.setup();
    const { unidades, clientes } = mocks.hook;
    mocks.hook.clientes = [...clientes, { id: 'CLI-2', nombre: 'Cliente Dos', estado: 'activo' }];
    mocks.hook.unidades = [
      { id: 'UN-1', vehiculo_id: 'VEH-ACTIVA', custodios_ids: ['C-1'], tipo: 'moto', activa: true },
      {
        id: 'UN-2',
        vehiculo_id: 'VEH-INACTIVA',
        custodios_ids: ['C-2'],
        tipo: 'moto',
        activa: false,
      },
      {
        id: 'UN-3',
        vehiculo_id: 'VEH-PRESTADA',
        custodios_ids: ['C-3'],
        tipo: 'patrulla',
        activa: true,
        cliente_id: 'CLI-2',
      },
      {
        id: 'UN-4',
        vehiculo_id: 'VEH-OTRA',
        custodios_ids: ['C-4'],
        tipo: 'moto',
        activa: true,
        cliente_id: 'CLI-9',
      },
    ] as never;
    try {
      render(<CrearViaje />);
      expect(screen.queryByText('VEH-ACTIVA')).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Seleccionar unidades' }));
      expect(screen.getByRole('dialog', { name: 'Seleccionar unidades' })).toBeInTheDocument();
      expect(screen.getByText('VEH-ACTIVA')).toBeInTheDocument();
      expect(screen.queryByText('VEH-INACTIVA')).not.toBeInTheDocument();
      expect(
        screen.getByRole('columnheader', { name: 'Cliente de la unidad' }),
      ).toBeInTheDocument();
      // El nombre sale del catálogo de clientes; sin nombre, el id; sin cliente, el aviso.
      expect(screen.getByText('Cliente Dos')).toBeInTheDocument();
      expect(screen.getByText('CLI-9')).toBeInTheDocument();
      expect(screen.getByText('Sin cliente')).toBeInTheDocument();
      // Sin cliente elegido no hay préstamo que reconocer.
      expect(screen.queryByText('Préstamo')).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Listo' }));

      await elegirCliente(user);
      await user.click(screen.getByRole('button', { name: 'Seleccionar unidades' }));
      // UN-3 (Cliente Dos) y UN-4 (CLI-9) sirven a otro cliente; UN-1 no tiene cliente.
      expect(screen.getAllByText('Préstamo')).toHaveLength(2);
    } finally {
      mocks.hook.unidades = unidades;
      mocks.hook.clientes = clientes;
    }
  });
});

describe('CrearViaje · resumen de la escolta', () => {
  it('resume las unidades elegidas en el modal con vehículo y custodios legibles, sin ids', async () => {
    const user = userEvent.setup();
    const { unidades } = mocks.hook;
    mocks.hook.unidades = [
      {
        id: 'UN-10',
        vehiculo_id: 'VEH-10',
        vehiculo: { economico: 'ECO-10', placas: 'ABC-123' },
        custodios_ids: ['C-10', 'C-11'],
        custodios: [
          { id: 'C-10', nombre: 'Ana López' },
          { id: 'C-11', nombre: 'Beto Ruiz' },
        ],
        tipo: 'patrulla',
        activa: true,
      },
    ] as never;
    try {
      render(<CrearViaje />);
      expect(screen.getByText('Sin unidades seleccionadas')).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: 'Seleccionar unidades' }));
      const modal = screen.getByRole('dialog', { name: 'Seleccionar unidades' });
      await user.click(within(modal).getAllByRole('checkbox').at(-1)!);
      await user.click(within(modal).getByRole('button', { name: 'Listo' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      const resumen = screen.getByRole('list', { name: 'Unidades seleccionadas' });
      expect(resumen).toHaveTextContent('ECO-10 · ABC-123');
      expect(resumen).toHaveTextContent('Ana López, Beto Ruiz');
      expect(resumen).not.toHaveTextContent(/UN-10|VEH-10|C-10|C-11/);
      expect(screen.getByRole('button', { name: 'Cambiar selección' })).toBeInTheDocument();
    } finally {
      mocks.hook.unidades = unidades;
    }
  });
});

describe('CrearViaje · motivo del botón deshabilitado', () => {
  it('dice el primer motivo que aplica y lo quita cuando todo está completo', async () => {
    const user = userEvent.setup();
    render(<CrearViaje />);

    expect(screen.getByText('Elige un cliente.')).toBeInTheDocument();
    await elegirCliente(user);
    expect(screen.getByText('Indica el origen.')).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Origen' }), 'Origen 1');
    expect(
      screen.getByText('Completa el destino final y los destinos intermedios.'),
    ).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Destino final' }), 'Destino final 1');
    await user.click(screen.getByLabelText('Seguimiento con múltiples destinos'));
    expect(
      screen.getByText('Completa el destino final y los destinos intermedios.'),
    ).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Destino 1' }), 'Destino 1');
    expect(screen.getByText('Elige el tipo de escolta.')).toBeInTheDocument();
    await elegirOpcion(user, 'Tipo de escolta', 'Patrulla');
    await user.click(screen.getByLabelText('Agregar sobreescolta'));
    expect(screen.getByText('Elige el tipo de sobreescolta.')).toBeInTheDocument();
    await elegirOpcion(user, 'Tipo de sobreescolta', 'Moto');
    expect(screen.getByText('Indica una fecha y hora válidas.')).toBeInTheDocument();
    await escribirFecha(user, FECHA_TEXTO);
    await escribirHora(user, HORA_DIGITOS, 'a');

    expect(botonConfirmar()).toBeEnabled();
    expect(screen.queryByText('Indica una fecha y hora válidas.')).not.toBeInTheDocument();
  });
});

describe('CrearViaje · resultado', () => {
  beforeEach(() => {
    mocks.crear.mockReset();
    mocks.navigate.mockReset();
  });

  it('con la asignación fallida se queda en la pantalla y no deja reenviar', async () => {
    const user = userEvent.setup();
    mocks.crear.mockResolvedValue({
      tipo: 'asignacion_fallida',
      viaje: { id: 'VJ-5', estado: 'APROBADO', origen: 'Origen 1' },
      error: new Error('Una unidad ya no está disponible.'),
    });
    render(<CrearViaje />);

    await completarFormulario(user);
    await user.click(botonConfirmar());

    expect(await screen.findByText(/asignación no pudo confirmarse/)).toBeInTheDocument();
    expect(mocks.navigate).not.toHaveBeenCalled();
    expect(botonConfirmar()).toBeDisabled();
    expect(screen.getByRole('textbox', { name: 'Origen' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeEnabled();

    await user.click(botonConfirmar());
    expect(mocks.crear).toHaveBeenCalledOnce();

    await user.click(screen.getByRole('button', { name: 'Ir al viaje' }));
    expect(mocks.navigate).toHaveBeenCalledWith({ to: '/viajes/$id', params: { id: 'VJ-5' } });
  });
});

describe('CrearViaje · redirección con la guarda de captura', () => {
  beforeEach(() => {
    mocks.routerReal = true;
    mocks.crear.mockReset();
    tokenStore.guardar(parseSesion(createSessionWire('operador')));
  });
  afterEach(() => {
    mocks.routerReal = false;
    tokenStore.limpiar();
  });

  it('al crear navega al detalle con el aviso pendiente y no pide «¿Salir sin enviar?»', async () => {
    const user = userEvent.setup();
    mocks.crear.mockResolvedValue({
      tipo: 'aprobado',
      viaje: { id: 'VJ-7', estado: 'APROBADO', origen: 'Origen 1' },
    });
    const raiz = createRootRoute({
      component: () => (
        <>
          <GuardaCaptura />
          <Outlet />
        </>
      ),
    });
    const router = createRouter({
      routeTree: raiz.addChildren([
        createRoute({ getParentRoute: () => raiz, path: '/viajes/crear', component: CrearViaje }),
        createRoute({
          getParentRoute: () => raiz,
          path: '/viajes/$id',
          component: () => <p>Detalle del viaje</p>,
        }),
      ]),
      history: createMemoryHistory({ initialEntries: ['/viajes/crear'] }),
    });
    render(<RouterProvider router={router} />);
    await screen.findByRole('button', { name: 'Confirmar creación' });

    await completarFormulario(user);
    await user.click(botonConfirmar());

    expect(await screen.findByText('Detalle del viaje')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/viajes/VJ-7');
    expect(screen.queryByText('¿Salir sin enviar?')).not.toBeInTheDocument();
    expect(tomarAvisoPendiente()).toEqual({ mensaje: 'Viaje creado.', variante: 'success' });
  });
});
