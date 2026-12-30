/*
 * Solicitudes del Jefe Operativo y catálogos del Coordinador, contra el bundle mock.
 *
 * Semilla usada: SOL-1003 y SOL-1004 pagadas, a la espera de la decisión del Jefe Operativo
 * (`src/mocks/solicitudes.ts`); 12 vehículos y 14 custodios en el catálogo.
 */
import { expect, test } from '@playwright/test';
import { entradaMenu, entrarA } from './support/sesion';

test('el Jefe Operativo aprueba una solicitud pagada', async ({ page }) => {
  await entrarA(page, 'operador', '/solicitudes?id=SOL-1003', /\/solicitudes\?id=SOL-1003$/);
  await expect(page.getByText('Solicitud de Cliente Norte')).toBeVisible();

  await page.getByRole('button', { name: 'Aprobar' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Aprobar solicitud' });
  await expect(dialogo).toContainText('se crea el viaje con el mismo identificador');
  await dialogo.getByRole('button', { name: 'Aprobar' }).click();
  await expect(dialogo).toBeHidden();

  // La solicitud ya no espera decisión y el viaje existe en la bandeja (la fila se reconoce por su ruta, que ya no muestra el id).
  await expect(page.getByRole('button', { name: 'Aprobar' })).toHaveCount(0);
  await entradaMenu(page, 'Viajes').click();
  await expect(page.getByRole('row', { name: /Lázaro Cárdenas → Querétaro/ })).toContainText(
    /aprobado/i,
  );
});

test('el Coordinador da de alta un vehículo en el catálogo', async ({ page }) => {
  await entrarA(page, 'coordinador', '/catalogos');
  await expect(page.getByRole('tab', { name: /Vehículos\s*15/ })).toBeVisible();

  await page.getByRole('button', { name: 'Nuevo vehículo' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Nuevo vehículo' });
  await dialogo.getByText('Coche', { exact: true }).click();
  await dialogo.getByLabel('Económico (opcional)').fill('P-200');
  await dialogo.getByLabel('Placas (opcional)').fill('TST-0001');
  await dialogo.getByRole('button', { name: 'Guardar vehículo' }).click();

  await expect(dialogo).toBeHidden();
  await expect(page.getByRole('tab', { name: /Vehículos\s*16/ })).toBeVisible();
});

test('el Jefe Operativo consulta los catálogos sin poder escribir en ellos', async ({ page }) => {
  await entrarA(page, 'operador', '/catalogos');
  await expect(page.getByRole('tab', { name: /Vehículos\s*15/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nuevo vehículo' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Editar vehículo/ })).toHaveCount(0);
});
