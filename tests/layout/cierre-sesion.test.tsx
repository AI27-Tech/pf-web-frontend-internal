/*
 * Cierre de sesión desde el shell: siempre lleva al login; si bff no confirma el cierre, el login
 * se abre con el aviso `cierre_no_confirmado` para que el usuario no quede sin respuesta.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Rol } from '@ai27-tech/contracts/roles';
import type { Usuario } from '@/lib/contracts';
import { AppShell } from '@/components/layout/AppShell';

const navigate = vi.fn();
const logout = vi.fn();
const usuario: Usuario = { id: 'ana.lopez', rol: Rol.Administrador, audiencia: 'Interno' };

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({ usuario, renovacionFallida: false, logout }),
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
  NavigationSidebar: ({ onLogout }: { onLogout: () => void }) => (
    <button type="button" onClick={onLogout}>
      salir
    </button>
  ),
}));

afterEach(() => {
  cleanup();
  navigate.mockReset();
  logout.mockReset();
});

describe('AppShell · cerrar sesión', () => {
  it('con el cierre confirmado solo navega al login', async () => {
    logout.mockResolvedValue(true);
    render(<AppShell />);
    await userEvent.click(screen.getByRole('button', { name: 'salir' }));
    expect(navigate).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith({ to: '/login' });
  });

  it('si bff no confirma el cierre, abre el login con el aviso', async () => {
    logout.mockResolvedValue(false);
    render(<AppShell />);
    await userEvent.click(screen.getByRole('button', { name: 'salir' }));
    expect(navigate).toHaveBeenLastCalledWith({
      to: '/login',
      search: { motivo: 'cierre_no_confirmado' },
    });
  });
});
