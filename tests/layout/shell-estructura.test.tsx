/*
 * Estructura del shell: el contenido va en un <main> con enlace para saltarse la navegación, el
 * menú recuerda si estaba colapsado y "Sin sesión activa" ofrece ir al login.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Rol } from '@ai27-tech/contracts/roles';
import type { Usuario } from '@/lib/contracts';
import { AppShell } from '@/components/layout/AppShell';

const navigate = vi.fn();
let usuarioActual: Usuario | null = null;

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({ usuario: usuarioActual, renovacionFallida: false, logout: vi.fn() }),
}));
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
  useRouterState: ({
    select,
  }: {
    select: (estado: { location: { pathname: string } }) => unknown;
  }) => select({ location: { pathname: '/' } }),
}));
vi.mock('@/components/layout/NavigationSidebar', () => ({
  NavigationSidebar: ({
    collapsed,
    onToggleCollapse,
  }: {
    collapsed: boolean;
    onToggleCollapse: () => void;
  }) => (
    <button type="button" onClick={onToggleCollapse}>
      {collapsed ? 'menu colapsado' : 'menu expandido'}
    </button>
  ),
}));

const usuario: Usuario = { id: 'ana.lopez', rol: Rol.Administrador, audiencia: 'Interno' };

afterEach(() => {
  cleanup();
  navigate.mockReset();
  localStorage.clear();
  usuarioActual = null;
});

describe('AppShell · estructura', () => {
  it('pone el contenido en un <main> al que apunta el enlace "Saltar al contenido"', () => {
    usuarioActual = usuario;
    render(
      <AppShell>
        <h1>Pantalla</h1>
      </AppShell>,
    );
    const principal = screen.getByRole('main');
    expect(principal).toHaveAttribute('id', 'contenido-principal');
    expect(principal).toContainElement(screen.getByRole('heading', { name: 'Pantalla' }));
    expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toHaveAttribute(
      'href',
      '#contenido-principal',
    );
  });

  it('recuerda el menú colapsado al volver a montar el shell', async () => {
    usuarioActual = usuario;
    const primera = render(<AppShell />);
    await userEvent.click(screen.getByRole('button', { name: 'menu expandido' }));
    expect(screen.getByRole('button', { name: 'menu colapsado' })).toBeInTheDocument();
    primera.unmount();

    render(<AppShell />);
    expect(screen.getByRole('button', { name: 'menu colapsado' })).toBeInTheDocument();
  });

  it('sin sesión ofrece ir a iniciar sesión', async () => {
    render(<AppShell />);
    await userEvent.click(screen.getByRole('button', { name: 'Ir a iniciar sesión' }));
    expect(navigate).toHaveBeenCalledWith({ to: '/login' });
  });
});
