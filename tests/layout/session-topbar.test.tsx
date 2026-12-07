/*
 * Topbar: muestra el rol en un Badge y, solo para los roles con alcance propio, cuántos
 * clientes tiene. Nunca pinta el `sub` del token (UUID) como si fuera el nombre.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Rol } from '@ai27-tech/contracts/roles';
import type { Usuario } from '@/lib/contracts';
import { SessionTopbar } from '@/components/layout/SessionTopbar';

let usuarioActual: Usuario | null = null;
const useMiAlcance = vi.fn();

vi.mock('@/context/SessionContext', () => ({
  useSession: () => ({ usuario: usuarioActual }),
}));
vi.mock('@/features/viajes/useMiAlcance', () => ({
  useMiAlcance: (habilitado: boolean) => useMiAlcance(habilitado),
}));

const UUID = '3f2b8c1e-6a4d-4e0b-9d57-1c2a7b9e4f10';
const con = (rol: Rol): Usuario => ({ id: UUID, rol, audiencia: 'Interno' });

afterEach(() => {
  cleanup();
  useMiAlcance.mockReset();
});

describe('SessionTopbar', () => {
  it('muestra el rol legible y no el UUID del sujeto', () => {
    usuarioActual = con(Rol.JefeOperativo);
    useMiAlcance.mockReturnValue({ data: undefined });
    render(<SessionTopbar />);
    expect(screen.getByText('Jefe Operativo')).toBeInTheDocument();
    expect(screen.queryByText(UUID)).not.toBeInTheDocument();
  });

  it('un rol sin alcance propio no pide ni muestra el alcance', () => {
    usuarioActual = con(Rol.Administrador);
    useMiAlcance.mockReturnValue({ data: undefined });
    render(<SessionTopbar />);
    expect(useMiAlcance).toHaveBeenCalledWith(false);
    expect(screen.queryByText(/cliente/i)).not.toBeInTheDocument();
  });

  it('un Monitorista ve cuántos clientes tiene, sin la lista', () => {
    usuarioActual = con(Rol.Monitorista);
    useMiAlcance.mockReturnValue({ data: { clientes_efectivos_ids: ['a', 'b', 'c'] } });
    render(<SessionTopbar />);
    expect(useMiAlcance).toHaveBeenCalledWith(true);
    expect(screen.getByText('3 clientes')).toBeInTheDocument();
    expect(screen.getByText('Monitorista')).toBeInTheDocument();
  });

  it('usa singular con un solo cliente', () => {
    usuarioActual = con(Rol.Supervisor);
    useMiAlcance.mockReturnValue({ data: { clientes_efectivos_ids: ['a'] } });
    render(<SessionTopbar />);
    expect(screen.getByText('1 cliente')).toBeInTheDocument();
  });
});
