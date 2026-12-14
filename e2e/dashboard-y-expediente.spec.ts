/*
 * Dashboard de monitoreo, expediente y evidencia del viaje, contra el bundle mock.
 *
 * Semilla usada (src/mocks/almacen-viajes.ts): tres viajes en recorrido (VJ-1001, VJ-1006,
 * VJ-1010) y dos aprobados (VJ-1002, VJ-1005) en las tarjetas del dashboard; VJ-1001 sin evidencia.
 */
import { expect, test } from '@playwright/test';
import { entrarA } from './support/sesion';

// TODO(rediseño): KPIs y tabla desconectados del dashboard; se reactiva al volver a conectarlos.
test.skip('el Monitorista ve los indicadores del dashboard y llega a la bandeja de viajes', async ({
  page,
}) => {
  await entrarA(page, 'monitorista', '/monitoreo/dashboard');

  await expect(page.getByText('VIAJES EN TRÁNSITO')).toBeVisible();
  await expect(page.getByText('3 viajes', { exact: true })).toBeVisible();
  await expect(page.getByText('VIAJES APROBADOS')).toBeVisible();
  await expect(page.getByText('2 viajes', { exact: true })).toBeVisible();
  await expect(page.getByRole('row', { name: /VJ-1001/ })).toBeVisible();

  await page.getByRole('link', { name: 'Ver todos los viajes' }).first().click();
  await expect(page).toHaveURL(/\/viajes$/);
  await expect(page.getByRole('row', { name: /VJ-1001/ })).toBeVisible();
});

test('el Monitorista sube evidencia al expediente de un viaje', async ({ page }) => {
  await entrarA(page, 'monitorista', '/viajes/VJ-1001/expediente');
  await expect(page.getByText('Sin evidencia')).toBeVisible();

  await page.locator('input[type="file"]').setInputFiles({
    name: 'foto-sello.png',
    mimeType: 'image/png',
    buffer: Buffer.from('contenido de prueba'),
  });
  await page.getByRole('button', { name: 'Subir evidencia' }).click();

  await expect(page.getByRole('row', { name: /foto-sello\.png/ })).toBeVisible();
  await expect(page.getByText('Sin evidencia')).toHaveCount(0);
});

test('el Monitorista descarga el expediente de un viaje', async ({ page }) => {
  await entrarA(page, 'monitorista', '/viajes/VJ-1001/expediente');
  await expect(page.getByText('Descarga del expediente')).toBeVisible();

  const descarga = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar expediente' }).click();

  expect((await descarga).suggestedFilename()).toBe('expediente-VJ-1001.json');
  await expect(page.getByText('Expediente descargado')).toBeVisible();
});
