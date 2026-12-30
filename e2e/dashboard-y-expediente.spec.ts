/*
 * Dashboard de monitoreo, expediente y evidencia del viaje, contra el bundle mock.
 *
 * Semilla usada (src/mocks/almacen-viajes.ts): tres viajes en recorrido (VJ-1001, VJ-1006,
 * VJ-1010), cada uno con posición en el mock de posiciones, y viajes aprobados en las tarjetas del
 * dashboard; VJ-1001 sin evidencia.
 */
import { expect, test } from '@playwright/test';
import { entrarA } from './support/sesion';

test('el Monitorista ve los indicadores, la lista y el mapa del dashboard, y abre un viaje desde el mapa', async ({
  page,
}) => {
  await entrarA(page, 'monitorista', '/monitoreo/dashboard');
  const indicadores = page.getByRole('group', { name: 'Indicadores de viajes en curso' });
  await expect(indicadores.getByText('Viajes en tránsito')).toBeVisible();
  await expect(indicadores.getByText('Viajes aprobados')).toBeVisible();
  await expect(page.getByRole('row', { name: /VJ-1001/ })).toBeVisible();
  // Cada viaje en curso con posición tiene su punto en el mapa, rotulado con su número.
  await expect(page.getByRole('img', { name: 'Unidad VJ-1001' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Unidad VJ-1006' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Unidad VJ-1010' })).toBeVisible();
  // Un clic en el punto abre los paneles de ese viaje.
  await page.getByRole('img', { name: 'Unidad VJ-1006' }).click();
  await expect(page.getByRole('region', { name: 'Detalle del viaje' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Ruta' })).toBeVisible();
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
