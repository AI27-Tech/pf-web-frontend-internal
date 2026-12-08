/*
 * Helpers de sesión para los e2e contra el bundle mock.
 *
 * La sesión vive solo en memoria (no hay token persistido), así que se entra siempre por
 * `/login` y no con un `goto` posterior a una ruta privada. Las cuentas son las del catálogo
 * demo (`src/mocks/data.ts`, `CUENTAS_DEMO`): una por rol, contraseña común y segundo factor
 * `123456` (DEC-094).
 */
import { expect, type Locator, type Page } from '@playwright/test';

/** Cuentas demo del mock. Una por rol interno. */
export const CUENTAS = [
  'operador',
  'monitorista',
  'supervisor',
  'coordinador',
  'ejecutivo',
  'reaccion',
  'administrador',
  'cotizacion',
] as const;

export type Cuenta = (typeof CUENTAS)[number];

const CONTRASENA_DEMO = 'demo1234';
const SEGUNDO_FACTOR_DEMO = '123456';

/**
 * Inicia sesión con una cuenta demo. Con `destino` abre `/login?redirect=<destino>`; sin él, el
 * login lleva a la pantalla de inicio del rol. No espera a que cargue el destino.
 */
export async function iniciarSesion(page: Page, cuenta: Cuenta, destino?: string): Promise<void> {
  await page.goto(destino ? `/login?redirect=${destino}` : '/login');
  await page.getByPlaceholder('nombre@empresa.com').fill(`${cuenta}@demo.ai27`);
  await page.getByPlaceholder('••••••••').fill(CONTRASENA_DEMO);
  await page.getByPlaceholder('Código de 6 dígitos').fill(SEGUNDO_FACTOR_DEMO);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
}

/** Inicia sesión y espera a estar en `ruta` (expresión regular sobre la URL completa). */
export async function entrarA(
  page: Page,
  cuenta: Cuenta,
  destino: string,
  ruta: RegExp = new RegExp(`${destino.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`),
): Promise<void> {
  await iniciarSesion(page, cuenta, destino);
  await expect(page).toHaveURL(ruta);
}

/**
 * Entrada del menú lateral por su nombre: un enlace, o un botón si la sección no navega. Se
 * acota a los elementos de la barra lateral (`data-sidebar-item`) porque el migas de pan también
 * es una `navigation` y repite nombres como «Viajes».
 */
export function entradaMenu(page: Page, nombre: string): Locator {
  return page.locator('[data-sidebar-item]').filter({ hasText: new RegExp(`^\\s*${nombre}\\s*$`) });
}
