/*
 * Enlace de vehículos de Motive en /catalogos (E2-T12, DEC-163) contra el bundle mock. La tabla de
 * vehículos muestra el estado y el modal «Vehículo en Motive» hace la operación.
 * Habilitados: jefe_operativo (`operador`), coordinador y administrador. Cualquier otro rol no
 * llega a la sección. El flujo con datos reales (5.6) queda bloqueado hasta que `core` suba los pines.
 */
import { expect, test } from '@playwright/test';
import { entrarA, type Cuenta } from './support/sesion';

const HABILITADOS: readonly Cuenta[] = ['operador', 'coordinador', 'administrador'];

for (const cuenta of HABILITADOS) {
  test(`${cuenta}: enlaza, cambia y quita el vehículo de Motive desde la tabla`, async ({
    page,
  }) => {
    await entrarA(page, cuenta, '/catalogos');
    const fila = (economico: string) => page.getByRole('row').filter({ hasText: economico });

    // El contador neutro de la cabecera y el estado de cada vehículo en la tabla.
    await expect(page.getByText('4 sin enlazar')).toBeVisible();
    await expect(fila('P-101').getByText('Enlazado')).toBeVisible();
    await expect(fila('P-102').getByText('Sin enlazar')).toBeVisible();

    // Enlazar P-102 en el modal.
    await fila('P-102')
      .getByRole('button', { name: /^Enlazar / })
      .click();
    const dialogo = page.getByRole('dialog');
    await dialogo.getByRole('combobox').click();
    await page.getByRole('option', { name: /MTV-1002/ }).click();
    await dialogo.getByRole('button', { name: 'Enlazar', exact: true }).click();
    await expect(dialogo.getByText('Enlazado')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(fila('P-102').getByText('MTV-1002')).toBeVisible();

    // Cambiar P-101 con confirmación dentro del mismo modal.
    await fila('P-101')
      .getByRole('button', { name: /^Cambiar o quitar el enlace de / })
      .click();
    await dialogo.getByRole('combobox').click();
    await page.getByRole('option', { name: /MTV-1001/ }).click();
    await dialogo.getByRole('button', { name: 'Cambiar', exact: true }).click();
    await dialogo.getByRole('button', { name: 'Sí, cambiar enlace' }).click();
    await expect(dialogo.getByText('MTV-1001')).toBeVisible();

    // Quitar: el vehículo vuelve a «Sin enlazar» y la historia lo registra.
    await dialogo.getByRole('button', { name: 'Quitar enlace' }).click();
    await dialogo.getByRole('button', { name: 'Sí, quitar enlace' }).click();
    await expect(dialogo.getByText('Sin enlazar')).toBeVisible();
    await dialogo.getByRole('tab', { name: /Historia/ }).click();
    await expect(dialogo.getByText('Enlace quitado')).toBeVisible();
  });
}

test('un rol sin permiso no llega a la sección de Motive', async ({ page }) => {
  await entrarA(page, 'monitorista', '/catalogos');
  await expect(page.getByText('Sin permiso')).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Motive' })).toHaveCount(0);
});
