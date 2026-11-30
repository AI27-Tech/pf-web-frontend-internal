/*
 * E8-T19 · bloque 4.2 (adopción de `@ai27-tech/ui` 0.3.0-beta.1).
 *
 * `Administracion` usa `PageHeader` con el `id` y el `tabIndex` puestos en un `span`
 * dentro del título. Esta prueba fija tres cosas: el `h1` lo genera la librería, la
 * sección se nombra con el título y el foco llega al texto del título.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Rol } from '@ai27-tech/contracts/roles';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { AdministracionProvider } from '@/context/AdministracionContext';
import { Administracion } from '@/features/administracion/Administracion';

import { crearPuertoFalso } from './puertoFalso';

let sesionActual: { usuario: { id: string; rol: Rol } } | null = null;

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({
    sesion: sesionActual,
    usuario: sesionActual?.usuario ?? null,
  }),
}));

afterEach(() => {
  cleanup();
  sesionActual = null;
});

function renderizarAdministrador(
  props: {
    seccion?: 'usuarios' | 'organizaciones';
    usuarioId?: string | null;
    onCambiarSeccion?: (seccion: 'usuarios' | 'organizaciones') => void;
    onAbrirUsuario?: (id: string | null) => void;
  } = {},
) {
  sesionActual = { usuario: { id: 'usr-admin', rol: Rol.Administrador } };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AdministracionProvider port={crearPuertoFalso()}>
        <Administracion
          seccion={props.seccion ?? 'usuarios'}
          usuarioId={props.usuarioId ?? null}
          onCambiarSeccion={props.onCambiarSeccion ?? (() => {})}
          onAbrirUsuario={props.onAbrirUsuario ?? (() => {})}
        />
      </AdministracionProvider>
    </QueryClientProvider>,
  );
}

describe('E8-T19 · bloque 4.2: encabezado de Administración', () => {
  it('el h1 lo genera PageHeader y contiene el texto con el id de foco', () => {
    renderizarAdministrador();

    const encabezado = screen.getByRole('heading', { level: 1, name: 'Administración' });
    const texto = document.getElementById('administracion-titulo');

    expect(texto).not.toBeNull();
    expect(encabezado.contains(texto)).toBe(true);
    expect(texto?.tabIndex).toBe(-1);
  });

  it('la sección se nombra con el título', () => {
    renderizarAdministrador();

    expect(screen.getByRole('region', { name: 'Administración' })).toBeTruthy();
  });

  it('el foco llega al texto del título', () => {
    renderizarAdministrador();

    const texto = document.getElementById('administracion-titulo');
    texto?.focus();

    expect(document.activeElement).toBe(texto);
  });

  it('muestra la descripción de la pantalla', () => {
    renderizarAdministrador();
    expect(screen.getByText(/Gestiona usuarios, roles/)).toBeTruthy();
  });

  it('las secciones son pestañas y cambiar de pestaña avisa a la ruta', async () => {
    const onCambiarSeccion = vi.fn();
    renderizarAdministrador({ onCambiarSeccion });
    expect(screen.getByRole('tab', { name: 'Usuarios' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(screen.getByRole('tab', { name: 'Organizaciones' }));
    expect(onCambiarSeccion).toHaveBeenCalledWith('organizaciones');
  });

  it('sin usuario abierto no hay ruta de navegación', () => {
    renderizarAdministrador();
    expect(screen.queryByText('Detalle del usuario')).toBeNull();
  });

  it('con un usuario abierto, la ruta marca el detalle y "Usuarios" regresa al listado', async () => {
    const onAbrirUsuario = vi.fn();
    renderizarAdministrador({ usuarioId: 'SUJ-002', onAbrirUsuario });
    expect(screen.getByText('Detalle del usuario').closest('[aria-current="page"]')).not.toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Usuarios' }));
    expect(onAbrirUsuario).toHaveBeenCalledWith(null);
  });

  it('el botón de alta de usuario está en el encabezado y abre el diálogo de alta', async () => {
    renderizarAdministrador();
    const encabezado = screen.getByRole('heading', { level: 1 }).closest('header') as HTMLElement;
    const boton = within(encabezado).getByRole('button', { name: 'Nuevo usuario' });
    await userEvent.click(boton);
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });

  it('en Organizaciones el botón del encabezado es "Nueva organización" y abre su diálogo', async () => {
    renderizarAdministrador({ seccion: 'organizaciones' });
    expect(screen.queryByRole('button', { name: 'Nuevo usuario' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Nueva organización' }));
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });

  it('en el detalle de un usuario no hay botón de alta', () => {
    renderizarAdministrador({ usuarioId: 'SUJ-002' });
    expect(screen.queryByRole('button', { name: 'Nuevo usuario' })).toBeNull();
  });

  it('la pantalla no añade relleno propio: lo da el layout, como en las demás pantallas', () => {
    renderizarAdministrador();
    const raiz = screen.getByRole('region', { name: 'Administración' });
    expect(raiz.className).not.toMatch(/\bp-\d/);
  });
});
