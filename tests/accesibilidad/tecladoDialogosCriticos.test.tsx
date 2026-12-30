/*
 * Teclado y foco de los diálogos críticos del panel (tarjeta «Accesibilidad: diálogos con foco
 * y teclado, y lint jsx-a11y»): resolución de emergencia, revocación de sesiones, cierre de
 * viaje, ETA, fecha y hora del servicio y asignación de escolta.
 *
 * Cada diálogo se monta como en la pantalla: un botón lo abre y el contenido va dentro de
 * `Modal` de @ai27-tech/ui. Se verifica foco al abrir, trampa de foco con Tab y Mayús+Tab,
 * cierre con Escape, retorno del foco al botón, etiqueta del campo y error anunciado.
 */
import { useState, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Modal } from '@ai27-tech/ui';
import { Rol } from '@ai27-tech/contracts/roles';
import { AdministracionProvider } from '@/context/AdministracionContext';
import type { UsuarioResumen } from '@/lib/contracts/administracion';
import type { Unidad } from '@/lib/contracts/unidades';
import { RevocarSesionesDialog } from '@/features/administracion/RevocarSesionesDialog';
import { useEnvioUnico } from '@/features/administracion/useEnvioUnico';
import { DialogoResolucion } from '@/features/emergencias/DialogoResolucion';
import { AsignacionForm } from '@/features/viajes/detalle/asignacionForm';
import { CierreForm } from '@/features/viajes/detalle/cierreForm';
import { EtaForm } from '@/features/viajes/detalle/etaForm';
import { FechaHoraForm } from '@/features/viajes/detalle/fechaHoraForm';
import { crearPuertoFalso, type PuertoFalso } from '../administracion/puertoFalso';

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({
    sesion: { accessToken: 'token-prueba', usuario: { id: 'sub-admin', rol: 'administrador' } },
    usuario: { id: 'sub-admin', rol: 'administrador' },
  }),
}));

afterEach(() => {
  cleanup();
});

const ABRIR = 'Abrir diálogo';

/** Botón que abre el diálogo, como en la pantalla real. `contenido` recibe cómo cerrarlo. */
function ConDisparador({
  contenido,
}: {
  readonly contenido: (abierto: boolean, cerrar: () => void) => ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)}>
        {ABRIR}
      </button>
      {contenido(abierto, () => setAbierto(false))}
    </>
  );
}

/** Envuelve un formulario en `Modal`, como lo monta DetalleViaje o MenuAccionesViaje. */
function enModal(titulo: string, formulario: (cerrar: () => void) => ReactNode) {
  return (
    <ConDisparador
      contenido={(abierto, cerrar) => (
        <Modal open={abierto} onClose={cerrar} title={titulo}>
          {abierto && formulario(cerrar)}
        </Modal>
      )}
    />
  );
}

async function abrir(user: ReturnType<typeof userEvent.setup>) {
  const boton = screen.getByRole('button', { name: ABRIR });
  await user.click(boton);
  const dialogo = await screen.findByRole('dialog');
  return { boton, dialogo };
}

/** Foco al abrir, trampa con Tab y Mayús+Tab, Escape y retorno del foco. */
async function verificarFocoYTeclado(titulo: string, ui: ReactNode) {
  const user = userEvent.setup();
  render(ui);
  const { boton, dialogo } = await abrir(user);

  expect(dialogo).toHaveAttribute('aria-modal', 'true');
  expect(dialogo).toHaveAccessibleName(titulo);
  expect(dialogo.contains(document.activeElement)).toBe(true);

  for (let i = 0; i < 12; i += 1) {
    await user.tab();
    expect(dialogo.contains(document.activeElement)).toBe(true);
  }
  for (let i = 0; i < 12; i += 1) {
    await user.tab({ shift: true });
    expect(dialogo.contains(document.activeElement)).toBe(true);
  }

  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(boton).toHaveFocus();
}

const usuarioInterno: UsuarioResumen = {
  id: 'usr-1',
  nombre: 'Lupita Prueba',
  identificadorUsuario: 'lupita.prueba',
  rol: Rol.Monitorista,
  activo: true,
  esPropio: false,
};

function Revocacion({ puerto }: { readonly puerto: PuertoFalso }) {
  const envio = useEnvioUnico();
  return (
    <AdministracionProvider port={puerto}>
      <ConDisparador
        contenido={(abierto, cerrar) => (
          <RevocarSesionesDialog
            abierto={abierto}
            onCerrar={cerrar}
            usuario={usuarioInterno}
            relacion="ajeno"
            envio={envio}
            onResultado={vi.fn()}
          />
        )}
      />
    </AdministracionProvider>
  );
}

function unidad(id: string): Unidad {
  return {
    id,
    vehiculo_id: `veh-${id}`,
    custodios_ids: [],
    tipo: 'patrulla',
    activa: true,
    vehiculo: { economico: `ECO-${id}`, placas: `PL-${id}` },
  };
}

function asignacion(onConfirm: (ids: string[]) => Promise<void>) {
  return enModal('Asignar escolta', (cerrar) => (
    <AsignacionForm
      unidades={[unidad('A'), unidad('B')]}
      cargando={false}
      error={null}
      enviando={false}
      onConfirm={onConfirm}
      onCancel={cerrar}
      onReintentar={vi.fn()}
    />
  ));
}

describe('Resolver emergencia', () => {
  const ui = (error: string | null = null) => (
    <ConDisparador
      contenido={(abierto, cerrar) =>
        abierto && (
          <DialogoResolucion
            enviando={false}
            error={error}
            onCancelar={cerrar}
            onConfirmar={vi.fn().mockResolvedValue(true)}
          />
        )
      }
    />
  );

  it('foco, trampa de foco, Escape y retorno del foco', async () => {
    await verificarFocoYTeclado('Resolver emergencia', ui());
  });

  it('el campo tiene etiqueta y el error se anuncia', async () => {
    const user = userEvent.setup();
    render(ui('No se pudo resolver la emergencia.'));
    const { dialogo } = await abrir(user);
    expect(within(dialogo).getByRole('textbox', { name: /Nota de resolución/ })).toBeVisible();
    expect(within(dialogo).getByRole('alert')).toHaveTextContent(
      'No se pudo resolver la emergencia.',
    );
  });
});

describe('Revocar sesiones', () => {
  it('foco, trampa de foco, Escape y retorno del foco', async () => {
    await verificarFocoYTeclado('Revocar sesiones', <Revocacion puerto={crearPuertoFalso()} />);
  });

  it('el campo tiene etiqueta y el fallo del envío se anuncia', async () => {
    const puerto = crearPuertoFalso();
    puerto.espias.revocarSesiones.mockRejectedValue(new Error('caído'));
    const user = userEvent.setup();
    render(<Revocacion puerto={puerto} />);
    const { dialogo } = await abrir(user);
    await user.type(within(dialogo).getByRole('textbox', { name: /Motivo/ }), 'Equipo robado');
    await user.click(within(dialogo).getByRole('button', { name: 'Revocar sesiones' }));
    expect(await within(dialogo).findByRole('alert')).not.toBeEmptyDOMElement();
  });
});

describe('Cerrar servicio', () => {
  const ui = (onConfirm = vi.fn().mockResolvedValue(undefined)) =>
    enModal('Cerrar servicio', (cerrar) => (
      <CierreForm tipo="anticipado" onConfirm={onConfirm} onCancel={cerrar} />
    ));

  it('foco, trampa de foco, Escape y retorno del foco', async () => {
    await verificarFocoYTeclado('Cerrar servicio', ui());
  });

  it('el fallo se anuncia y queda enlazado al campo del motivo', async () => {
    const user = userEvent.setup();
    render(
      ui(vi.fn().mockRejectedValue(new Error('El cierre anticipado requiere una incidencia'))),
    );
    const { dialogo } = await abrir(user);
    await user.click(within(dialogo).getByRole('button', { name: 'Confirmar cierre' }));
    const alerta = await within(dialogo).findByRole('alert');
    expect(alerta).toHaveTextContent('El cierre anticipado requiere una incidencia');
    expect(within(dialogo).getByLabelText(/Motivo de cierre/)).toHaveAccessibleDescription(
      /El cierre anticipado requiere una incidencia/,
    );
  });
});

describe('Fijar ETA manual', () => {
  const ui = () =>
    enModal('Fijar ETA manual', (cerrar) => (
      <EtaForm onConfirm={vi.fn().mockResolvedValue(undefined)} onCancel={cerrar} />
    ));

  it('foco, trampa de foco, Escape y retorno del foco', async () => {
    await verificarFocoYTeclado('Fijar ETA manual', ui());
  });

  it('confirmar vacío anuncia el error y lo enlaza al campo', async () => {
    const user = userEvent.setup();
    render(ui());
    const { dialogo } = await abrir(user);
    await user.click(within(dialogo).getByRole('button', { name: 'Guardar ETA' }));
    const alerta = await within(dialogo).findByRole('alert');
    expect(alerta).toHaveTextContent('Por favor, ingresa una fecha y hora válida.');
    expect(within(dialogo).getByLabelText(/ETA estimado/)).toHaveAccessibleDescription(
      /ingresa una fecha y hora válida/,
    );
  });
});

describe('Fecha y hora del servicio', () => {
  const ui = (onConfirm = vi.fn().mockResolvedValue(undefined)) =>
    // Mismo título que monta `DetalleViaje.tsx` en producción.
    enModal('Completar fecha y hora del servicio', (cerrar) => (
      <FechaHoraForm
        fechaHoraActual="2099-01-01T18:00:00Z"
        onConfirm={onConfirm}
        onCancel={cerrar}
      />
    ));

  it('foco, trampa de foco, Escape y retorno del foco', async () => {
    await verificarFocoYTeclado('Completar fecha y hora del servicio', ui());
  });

  it('el fallo se anuncia y queda enlazado al campo', async () => {
    const user = userEvent.setup();
    render(ui(vi.fn().mockRejectedValue(new Error('La fecha ya no es válida.'))));
    const { dialogo } = await abrir(user);
    await user.click(within(dialogo).getByRole('button', { name: 'Guardar fecha y hora' }));
    expect(await within(dialogo).findByRole('alert')).toHaveTextContent(
      'La fecha ya no es válida.',
    );
    expect(within(dialogo).getByLabelText(/Fecha y hora del servicio/)).toHaveAccessibleDescription(
      /La fecha ya no es válida/,
    );
  });
});

describe('Asignar escolta', () => {
  it('foco, trampa de foco, Escape y retorno del foco', async () => {
    await verificarFocoYTeclado(
      'Asignar escolta',
      asignacion(vi.fn().mockResolvedValue(undefined)),
    );
  });

  it('la tabla tiene nombre y el fallo del envío se anuncia', async () => {
    const user = userEvent.setup();
    render(asignacion(vi.fn().mockRejectedValue(new Error('La unidad ya está ocupada.'))));
    const { dialogo } = await abrir(user);
    expect(within(dialogo).getByRole('table', { name: 'Unidades del roster' })).toBeVisible();
    const fila = within(dialogo).getByText(/ECO-A/).closest('tr');
    if (!fila) throw new Error('Sin fila para ECO-A');
    await user.click(within(fila).getByRole('checkbox'));
    await user.click(within(dialogo).getByRole('button', { name: 'Confirmar asignación' }));
    expect(await within(dialogo).findByRole('alert')).toHaveTextContent(
      'La unidad ya está ocupada.',
    );
  });
});
