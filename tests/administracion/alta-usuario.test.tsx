/*
 * Alta de usuario: rol en grupo de radios y organización en `Select`.
 *
 * El rol y la organización van dentro de `FormField`, así que su error aparece junto al
 * campo. Con rol `cliente`, la organización distingue cargando, error, lista vacía y lista.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { AdministracionProvider } from '@/context/AdministracionContext';
import type { Organizacion } from '@/lib/contracts/administracion';
import { AltaUsuarioDialog } from '@/features/administracion/AltaUsuarioDialog';
import { TEXTOS_ADMINISTRACION as TEXTOS } from '@/features/administracion/mensajes';
import { ETIQUETAS_ROL } from '@/lib/etiquetasRol';
import { useEnvioUnico, type EnvioUnico } from '@/features/administracion/useEnvioUnico';
import { crearPuertoFalso, type PuertoFalso } from './puertoFalso';

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({
    sesion: { accessToken: 'token-prueba' },
    usuario: { id: 'sub-admin', rol: 'administrador' },
  }),
}));

afterEach(cleanup);

const NORTE: Organizacion = {
  id: 'org-1',
  nombre: 'Transportes Norte',
  activa: true,
  usuariosActivos: 2,
};

function Montaje({
  puerto,
  children,
}: {
  readonly puerto: PuertoFalso;
  readonly children: (envio: EnvioUnico) => ReactNode;
}) {
  const envio = useEnvioUnico();
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <AdministracionProvider port={puerto}>{children(envio)}</AdministracionProvider>
    </QueryClientProvider>
  );
}

function montar(puerto: PuertoFalso) {
  const user = userEvent.setup();
  render(
    <Montaje puerto={puerto}>
      {(envio) => <AltaUsuarioDialog abierto onCerrar={vi.fn()} envio={envio} onAlta={vi.fn()} />}
    </Montaje>,
  );
  return user;
}

async function elegirRol(user: ReturnType<typeof userEvent.setup>, etiqueta: string) {
  await user.click(screen.getByRole('radio', { name: etiqueta }));
}

async function elegirOrganizacion(user: ReturnType<typeof userEvent.setup>, nombre: string) {
  await user.click(await screen.findByRole('combobox', { name: /Organización del cliente/ }));
  await user.click(await screen.findByRole('option', { name: nombre }));
}

async function capturarDatos(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/^Nombre/), 'Ana Nueva');
  await user.type(screen.getByLabelText(/^Identificador/), 'ana.nueva');
}

describe('Alta de usuario · rol y organización', () => {
  it('sin rol, el error aparece junto al campo y no se envía', async () => {
    const puerto = crearPuertoFalso();
    puerto.espias.listarOrganizaciones.mockResolvedValue([]);
    const user = montar(puerto);
    await capturarDatos(user);
    await user.click(screen.getByRole('button', { name: TEXTOS.altaCrear }));
    expect(await screen.findByText('Seleccione un rol.')).toBeTruthy();
    expect(puerto.espias.altaUsuario).not.toHaveBeenCalled();
  });

  it('mientras cargan las organizaciones no dice que no existen', async () => {
    const puerto = crearPuertoFalso();
    puerto.espias.listarOrganizaciones.mockReturnValue(new Promise(() => {}));
    const user = montar(puerto);
    await elegirRol(user, ETIQUETAS_ROL.cliente);
    const campo = await screen.findByRole('combobox', { name: /Organización del cliente/ });
    expect(campo).toBeDisabled();
    expect(campo).toHaveAttribute('placeholder', TEXTOS.altaOrganizacionCargando);
    expect(screen.queryByText(TEXTOS.sinOrganizaciones)).toBeNull();
  });

  it('sin organizaciones activas avisa que hay que crear una', async () => {
    const puerto = crearPuertoFalso();
    puerto.espias.listarOrganizaciones.mockResolvedValue([]);
    const user = montar(puerto);
    await elegirRol(user, ETIQUETAS_ROL.cliente);
    expect(await screen.findByText(TEXTOS.sinOrganizaciones)).toBeTruthy();
  });

  it('si la lista de organizaciones falla, ofrece reintentar', async () => {
    const puerto = crearPuertoFalso();
    puerto.espias.listarOrganizaciones.mockRejectedValue(new Error('caído'));
    const user = montar(puerto);
    await elegirRol(user, ETIQUETAS_ROL.cliente);
    expect(await screen.findByText(TEXTOS.organizacionesNoCargadas)).toBeTruthy();
    const antes = puerto.espias.listarOrganizaciones.mock.calls.length;
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    await waitFor(() =>
      expect(puerto.espias.listarOrganizaciones.mock.calls.length).toBeGreaterThan(antes),
    );
  });

  it('un cliente con organización se envía con su organizacionId', async () => {
    const puerto = crearPuertoFalso();
    puerto.espias.listarOrganizaciones.mockResolvedValue([NORTE]);
    puerto.espias.altaUsuario.mockResolvedValue({} as never);
    const user = montar(puerto);
    await capturarDatos(user);
    await elegirRol(user, ETIQUETAS_ROL.cliente);
    await elegirOrganizacion(user, 'Transportes Norte');
    await user.click(screen.getByRole('button', { name: TEXTOS.altaCrear }));
    await waitFor(() => expect(puerto.espias.altaUsuario).toHaveBeenCalledTimes(1));
    expect(puerto.espias.altaUsuario).toHaveBeenCalledWith(
      {
        nombre: 'Ana Nueva',
        identificadorUsuario: 'ana.nueva',
        rol: 'cliente',
        organizacionId: 'org-1',
      },
      'token-prueba',
    );
  });

  it('al pasar a un rol interno se descarta la organización elegida', async () => {
    const puerto = crearPuertoFalso();
    puerto.espias.listarOrganizaciones.mockResolvedValue([NORTE]);
    puerto.espias.altaUsuario.mockResolvedValue({} as never);
    const user = montar(puerto);
    await capturarDatos(user);
    await elegirRol(user, ETIQUETAS_ROL.cliente);
    await elegirOrganizacion(user, 'Transportes Norte');
    await elegirRol(user, ETIQUETAS_ROL.supervisor);
    expect(screen.queryByRole('combobox', { name: /Organización del cliente/ })).toBeNull();
    await user.click(screen.getByRole('button', { name: TEXTOS.altaCrear }));
    await waitFor(() => expect(puerto.espias.altaUsuario).toHaveBeenCalledTimes(1));
    expect(puerto.espias.altaUsuario).toHaveBeenCalledWith(
      { nombre: 'Ana Nueva', identificadorUsuario: 'ana.nueva', rol: 'supervisor' },
      'token-prueba',
    );
  });
});
