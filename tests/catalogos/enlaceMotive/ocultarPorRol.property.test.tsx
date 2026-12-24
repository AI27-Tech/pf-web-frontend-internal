import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, screen } from '@testing-library/react';
import fc from 'fast-check';
import {
  iniciarServidor,
  peticiones,
  reiniciarEntorno,
  renderizar,
  servidor,
  sesion,
  esPeticionMotive,
} from './soporte';

vi.mock('@/context/SessionContext', async () => (await import('./soporte')).sesionFalsa);
beforeAll(iniciarServidor);
afterEach(() => {
  cleanup();
  reiniciarEntorno();
});
afterAll(() => servidor.close());
import { Rol } from '@ai27-tech/contracts/roles';
import { Catalogos } from '@/features/catalogos/Catalogos';

/*
 * Propiedad 4 (E2-T12, R1.2): para todo rol fuera de administrador, coordinador y jefe_operativo,
 * no hay peticiones a las seis operaciones y no se renderiza la columna ni la lista.
 */
const HABILITADOS: readonly Rol[] = [Rol.Administrador, Rol.Coordinador, Rol.JefeOperativo];
const otros = Object.values(Rol).filter((r) => r !== Rol.Cliente && !HABILITADOS.includes(r));

describe('Propiedad 4 — ocultar por rol', () => {
  it('no pide ni muestra nada del enlace de Motive', async () => {
    expect(otros.length).toBeGreaterThan(0);
    await fc.assert(
      fc.asyncProperty(fc.constantFrom(...otros), async (rol) => {
        sesion.rol = rol;
        peticiones.length = 0;
        renderizar(<Catalogos />);
        await screen.findByText('Sin permiso');
        expect(screen.queryByRole('columnheader', { name: 'Motive' })).toBeNull();
        expect(screen.queryByText('Vehículos de Motive sin enlazar')).toBeNull();
        expect(screen.queryByText(/sin enlazar/)).toBeNull();
        expect(peticiones.filter(esPeticionMotive)).toEqual([]);
        cleanup();
      }),
      { numRuns: otros.length * 2 },
    );
  });
});
