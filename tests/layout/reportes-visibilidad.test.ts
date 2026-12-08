/*
 * E8-T17, tarea 30: la entrada «Reportes» del AppShell no aparece para reaccion,
 * jefe_operativo ni ejecutivo. Sí aparece para monitorista, supervisor, coordinador
 * y administrador. La negación real la aplica el bff; esta prueba cubre la afordancia.
 *
 * Tarjeta #40: mientras los reportes estén en construcción, la entrada se ve pero no navega:
 * lleva `noDisponible` con el texto para el usuario.
 */
import { describe, expect, it } from 'vitest';
import { Rol } from '@ai27-tech/contracts/roles';
import {
  entradasVisiblesPara,
  TEXTO_REPORTES_NO_DISPONIBLE,
} from '@/components/layout/navigationConfig';

function veReportes(rol: Rol): boolean {
  return entradasVisiblesPara(rol).some((item) => item.id === 'reportes');
}

describe('E8-T17 · entrada Reportes por rol', () => {
  it.each([Rol.Reaccion, Rol.JefeOperativo, Rol.Ejecutivo])('%s no ve Reportes', (rol) => {
    expect(veReportes(rol)).toBe(false);
  });

  it.each([Rol.Monitorista, Rol.Supervisor, Rol.Coordinador, Rol.Administrador])(
    '%s sí ve Reportes',
    (rol) => {
      expect(veReportes(rol)).toBe(true);
    },
  );
});

describe('Reportes en construcción', () => {
  it('el texto para el usuario no lleva códigos de historia', () => {
    expect(TEXTO_REPORTES_NO_DISPONIBLE).toBe('Reportes en proceso de construcción');
    expect(TEXTO_REPORTES_NO_DISPONIBLE).not.toMatch(/\bE\d+(-\w+)?\b/);
  });

  it.each([Rol.Monitorista, Rol.Supervisor, Rol.Coordinador, Rol.Administrador])(
    '%s ve la entrada Reportes marcada como no disponible',
    (rol) => {
      const reportes = entradasVisiblesPara(rol).find((item) => item.id === 'reportes');
      expect(reportes?.noDisponible).toBe(TEXTO_REPORTES_NO_DISPONIBLE);
    },
  );

  it('ninguna otra entrada del menú está marcada como no disponible', () => {
    const marcadas = entradasVisiblesPara(Rol.Administrador)
      .filter((item) => item.noDisponible)
      .map((item) => item.id);
    expect(marcadas).toEqual(['reportes']);
  });
});
