/*
 * Navegación accesible: el título de la pestaña identifica la pantalla y el foco
 * llega al h1 después de navegar con teclado o con atrás/adelante.
 */
import { expect, test, type Page } from '@playwright/test';

import { entrarA, entradaMenu } from './support/sesion';

/** Avanza con Tab hasta el enlace del menú; falla si no aparece en el ciclo. */
async function focusWithTab(page: Page, name: string): Promise<void> {
  const link = entradaMenu(page, name);
  for (let attempt = 0; attempt < 100; attempt += 1) {
    await page.keyboard.press('Tab');
    if (await link.evaluate((element) => element.ownerDocument.activeElement === element)) return;
  }
  throw new Error(`No se alcanzó con Tab la entrada de menú «${name}»`);
}

test('el título y el foco siguen a la navegación con teclado y al botón atrás', async ({
  page,
}) => {
  await entrarA(page, 'monitorista', '/monitoreo/dashboard');
  await expect(page.getByRole('heading', { name: 'Dashboard de Monitoreo' })).toBeVisible();

  await focusWithTab(page, 'Viajes');
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(/\/viajes$/);
  await expect(page).toHaveTitle('Viajes · AI27 · Panel interno');
  await expect(page.getByRole('heading', { name: 'Viajes', level: 1 })).toBeFocused();

  await page.goBack();

  await expect(page).toHaveURL(/\/monitoreo\/dashboard$/);
  await expect(page).toHaveTitle('Dashboard de Monitoreo · AI27 · Panel interno');
  await expect(
    page.getByRole('heading', { name: 'Dashboard de Monitoreo', level: 1 }),
  ).toBeFocused();
});
