/*
 * Enlace de vehículos de Motive en /catalogos (E2-T12, DEC-163) contra el bundle mock.
 * Habilitados: jefe_operativo (`operador`), coordinador y administrador. Cualquier otro rol no
 * llega a la sección. El flujo con datos reales (5.6) queda bloqueado hasta que `core` suba los pines.
 */
import { expect, test } from '@playwright/test';
import { entrarA, type Cuenta } from './support/sesion';

const HABILITADOS: readonly Cuenta[] = ['operador', 'coordinador', 'administrador'];

for (const cuenta of HABILITADOS) {
  test(`${cuenta}: enlaza, cambia y quita el vehículo de Motive`, async ({ page }) => {
    await entrarA(page, cuenta, '/catalogos');
    await expect(page.getByText('4 sin enlazar')).toBeVisible();

    // Enlazar desde la lista: la sugerencia única de B2474 se confirma a mano.
    await page.getByRole('button', { name: 'Confirmar enlace de B2474 con B2474' }).click();
    await expect(page.getByText('3 sin enlazar')).toBeVisible();

    // Cambiar: P-101 ya tiene enlace; se cambia por MTV-1002.
    await page.getByRole('button', { name: 'Vehículo en Motive de P-101 · ABC-1234' }).click();
    const dialogo = page.getByRole('dialog');
    await expect(dialogo.getByText('MTV-0001')).toBeVisible();
    await dialogo.getByRole('combobox').click();
    await page.getByRole('option', { name: /MTV-1002/ }).click();
    await dialogo.getByRole('button', { name: 'Cambiar', exact: true }).click();
    await page.getByRole('button', { name: 'Cambiar enlace' }).click();
    await expect(dialogo.getByText('MTV-1002')).toBeVisible();

    // Quitar: el vehículo vuelve a «Sin enlazar» y la historia lo registra.
    await dialogo.getByRole('button', { name: 'Quitar enlace' }).click();
    await page.getByRole('button', { name: 'Quitar enlace' }).last().click();
    await expect(dialogo.getByText('Sin enlazar')).toBeVisible();
    await expect(dialogo.getByText('Enlace quitado')).toBeVisible();
  });
}

test('un rol sin permiso no llega a la sección de Motive', async ({ page }) => {
  await entrarA(page, 'monitorista', '/catalogos');
  await expect(page.getByText('Sin permiso')).toBeVisible();
  await expect(page.getByText(/sin enlazar/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Vehículo en Motive de / })).toHaveCount(0);
});
