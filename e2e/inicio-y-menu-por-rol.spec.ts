/*
 * Inicio de sesión y pantalla de inicio por rol, contra el bundle mock.
 *
 * Cada rol, al iniciar sesión sin destino, aterriza en su pantalla (`getInitialRouteForRole`) y
 * ve en el menú lateral solo las secciones que le tocan (matriz de capacidades, M1). La tabla
 * `ESPERADO` es el resultado que fija la sección de permisos; no se deriva del código de la
 * aplicación, para que un cambio en la matriz haga fallar la prueba y obligue a revisarlo.
 *
 * Matriz completa y su origen: `docs/pruebas/matriz-flujos-por-rol.md`.
 */
import { expect, test } from '@playwright/test';
import { entradaMenu, iniciarSesion, type Cuenta } from './support/sesion';

const SECCIONES = [
  'Dashboard',
  'Pendientes',
  'Solicitudes',
  'Viajes',
  'Roster',
  'Conversaciones',
  'Emergencias',
  'Catálogos',
  'Reportes',
  'Administración',
] as const;

type Seccion = (typeof SECCIONES)[number];

interface Esperado {
  readonly inicio: RegExp;
  readonly titulo: string;
  readonly menu: readonly Seccion[];
}

const ESPERADO: Readonly<Record<Cuenta, Esperado>> = {
  operador: {
    inicio: /\/jefe-operativo\/panel$/,
    titulo: 'Pendientes',
    menu: ['Pendientes', 'Solicitudes', 'Viajes', 'Roster', 'Catálogos'],
  },
  monitorista: {
    inicio: /\/monitoreo\/dashboard$/,
    titulo: 'Dashboard de Monitoreo',
    menu: ['Dashboard', 'Viajes', 'Reportes'],
  },
  supervisor: {
    inicio: /\/monitoreo\/dashboard$/,
    titulo: 'Dashboard de Monitoreo',
    menu: ['Dashboard', 'Viajes', 'Conversaciones', 'Emergencias', 'Reportes'],
  },
  coordinador: {
    inicio: /\/monitoreo\/dashboard$/,
    titulo: 'Dashboard de Monitoreo',
    menu: ['Dashboard', 'Viajes', 'Conversaciones', 'Emergencias', 'Catálogos', 'Reportes'],
  },
  ejecutivo: {
    inicio: /\/conversaciones$/,
    titulo: 'Bandeja de conversaciones',
    menu: ['Conversaciones'],
  },
  reaccion: {
    inicio: /\/emergencias$/,
    titulo: 'Bandeja de Emergencias',
    menu: ['Emergencias'],
  },
  // El administrador no ve Emergencias: el BFF le responde 403 en la bandeja (DEC-130 a DEC-132).
  administrador: {
    inicio: /\/monitoreo\/dashboard$/,
    titulo: 'Dashboard de Monitoreo',
    menu: [
      'Dashboard',
      'Pendientes',
      'Solicitudes',
      'Viajes',
      'Roster',
      'Conversaciones',
      'Catálogos',
      'Reportes',
      'Administración',
    ],
  },
  cotizacion: {
    inicio: /\/solicitudes$/,
    titulo: 'Solicitudes',
    menu: ['Solicitudes'],
  },
};

for (const [cuenta, esperado] of Object.entries(ESPERADO) as [Cuenta, Esperado][]) {
  test(`${cuenta}: aterriza en su pantalla de inicio y ve solo su menú`, async ({ page }) => {
    await iniciarSesion(page, cuenta);

    await expect(page).toHaveURL(esperado.inicio);
    await expect(page.getByRole('heading', { name: esperado.titulo, level: 1 })).toBeVisible();
    // Ninguna pantalla de inicio anuncia contenido que todavía no existe.
    await expect(page.getByText(/Contenido pendiente/)).toHaveCount(0);

    for (const seccion of SECCIONES) {
      const entrada = entradaMenu(page, seccion);
      if (esperado.menu.includes(seccion)) {
        await expect(entrada, `${cuenta} debe ver «${seccion}»`).toBeVisible();
      } else {
        await expect(entrada, `${cuenta} no debe ver «${seccion}»`).toHaveCount(0);
      }
    }
  });
}
