/*
 * Emergencias, contra el bundle mock: el Monitorista la activa desde el viaje, Reacción la
 * reclama y la resuelve, y el Monitorista cierra la ya resuelta (DEC-028, DEC-130 a DEC-135).
 * Cada prueba parte de la misma semilla.
 *
 * Semilla usada (src/mocks/almacen-viajes.ts): em-001 abierta en VJ-1010, em-002 en atención con
 * otra persona en VJ-1006, em-003 resuelta en VJ-1001 y em-004 abierta en VJ-1001.
 */
import { expect, test } from '@playwright/test';
import { entrarA } from './support/sesion';

test('el Monitorista activa una emergencia en un viaje en recorrido', async ({ page }) => {
  await entrarA(page, 'monitorista', '/viajes/VJ-1008');
  await expect(page.getByText('Detalle del Viaje: VJ-1008')).toBeVisible();

  await page.getByRole('button', { name: 'Activar emergencia' }).first().click();
  const dialogo = page.getByRole('dialog', { name: 'Activar emergencia' });
  await dialogo.getByRole('button', { name: 'Activar', exact: true }).click();

  await expect(dialogo).toBeHidden();
  await expect(page.getByText('Emergencia activa')).toBeVisible();
  await expect(page.getByRole('button', { name: /Abierta/ })).toBeVisible();
});

test('Reacción reclama una emergencia abierta y la resuelve con una nota', async ({ page }) => {
  await entrarA(page, 'reaccion', '/emergencias/em-001');
  await expect(page.getByRole('heading', { name: 'Detalle de la Emergencia' })).toBeVisible();

  await page.getByRole('button', { name: 'Reclamar' }).click();
  await expect(page.getByText('Origen: Cliente · Responsable: Tú')).toBeVisible();

  await page.getByRole('button', { name: 'Resolver', exact: true }).click();
  const dialogo = page.getByRole('dialog', { name: 'Resolver emergencia' });
  await dialogo.getByLabel('Nota de resolución').fill('Unidad localizada y escoltada al destino.');
  await dialogo.getByRole('button', { name: 'Resolver', exact: true }).click();

  await expect(dialogo).toBeHidden();
  await expect(page.getByText(/Responsable: Tú/)).toBeVisible();
  await expect(page.getByText('RESUELTA').first()).toBeVisible();
});

test('el Supervisor ve la bandeja de emergencias pero no puede reclamar', async ({ page }) => {
  await entrarA(page, 'supervisor', '/emergencias/em-001');
  await expect(page.getByRole('heading', { name: 'Detalle de la Emergencia' })).toBeVisible();
  await expect(page.getByText('Origen: Cliente · Responsable: Sin reclamar')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reclamar' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Resolver', exact: true })).toHaveCount(0);
});

test('el Monitorista cierra una emergencia ya resuelta de su viaje', async ({ page }) => {
  await entrarA(page, 'monitorista', '/viajes/VJ-1001');
  await page.getByRole('button', { name: /Resuelta/ }).click();
  await page.getByRole('textbox', { name: /Nota \(1 a 1000/ }).fill('Caso revisado con Reacción.');
  await page.getByRole('button', { name: 'Agregar nota' }).click();
  await expect(page.getByText('Caso revisado con Reacción.')).toBeVisible();

  await page.getByRole('button', { name: 'Cerrar emergencia' }).click();
  await expect(page.getByText('Emergencia cerrada.')).toBeVisible();
  // El caso cerrado sale de la lista del viaje; queda solo la emergencia abierta.
  await expect(page.getByRole('button', { name: /Resuelta/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Abierta/ })).toBeVisible();
});
