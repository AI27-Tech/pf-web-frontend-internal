/*
 * Tarjeta #40: la entrada «Reportes» de la barra lateral se ve pero no navega mientras los
 * reportes estén en construcción. Queda atenuada y marcada como deshabilitada; el texto para el
 * usuario es su título (al pasar el cursor) y su descripción accesible, no una línea aparte.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Rol } from '@ai27-tech/contracts/roles';
import type { Usuario } from '@/lib/contracts';
import { NavigationSidebar } from '@/components/layout/NavigationSidebar';

const usuario: Usuario = { id: 'ana.lopez', rol: Rol.Monitorista, audiencia: 'Interno' };

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({ usuario, logout: vi.fn() }),
}));

vi.mock('@/features/viajes/useMiAlcance', () => ({ useMiAlcance: () => ({ data: undefined }) }));

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children, ...props }: { to: string; children?: React.ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useLocation: () => ({ pathname: '/' }),
}));

afterEach(cleanup);

const TEXTO = 'Reportes en proceso de construcción';
const noop = () => {};

describe.each([
  ['expandida', false],
  ['contraída', true],
])('NavigationSidebar %s · Reportes en construcción', (_nombre, contraida) => {
  it('muestra Reportes sin enlace, deshabilitado y con el texto como título', () => {
    render(<NavigationSidebar collapsed={contraida} onToggleCollapse={noop} onLogout={noop} />);

    expect(screen.queryByRole('link', { name: /Reportes/ })).not.toBeInTheDocument();
    const entrada = screen.getByTitle(TEXTO);
    expect(entrada).toHaveAttribute('aria-disabled', 'true');
    expect(entrada).toHaveAccessibleDescription(TEXTO);
  });

  it('no pinta el texto como una línea aparte en la barra', () => {
    render(<NavigationSidebar collapsed={contraida} onToggleCollapse={noop} onLogout={noop} />);

    expect(screen.queryByText(TEXTO)).not.toBeInTheDocument();
  });
});

describe('NavigationSidebar · las demás entradas', () => {
  it('siguen siendo enlaces', () => {
    render(<NavigationSidebar collapsed={false} onToggleCollapse={noop} onLogout={noop} />);

    expect(screen.getByRole('link', { name: /Dashboard/ })).toHaveAttribute(
      'href',
      '/monitoreo/dashboard',
    );
    expect(screen.getByRole('link', { name: /Viajes/ })).toBeInTheDocument();
  });
});
