/*
 * Roster del Jefe Operativo (E8-T21) contra el bundle mock: el usuario demo es
 * `jefe_operativo`, ve la entrada Roster y da de alta una unidad. Los handlers MSW
 * aplican las reglas del servidor (src/mocks/roster.ts).
 */

import { expect, test } from '@playwright/test';

test('el Jefe Operativo entra a Roster por la navegación y da de alta una unidad', async ({
  page,
}) => {
  await page.goto('/login?redirect=/viajes');
  await page.getByPlaceholder('nombre@empresa.com').fill('operador@demo.ai27');
  await page.getByPlaceholder('••••••••').fill('demo1234');
  await page.getByPlaceholder('Código de 6 dígitos').fill('123456');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/\/viajes$/);

  await page.getByRole('link', { name: 'Roster' }).click();
  await expect(page).toHaveURL(/\/roster$/);
  const roster = page.getByRole('table', { name: 'Roster de unidades' });
  await expect(roster.getByText('P-101 · ABC-1234')).toBeVisible();

  await page.getByRole('button', { name: 'Nueva unidad' }).click();
  // Vehículo y custodio son selectores con búsqueda. El de custodios aparece al elegir el vehículo.
  await page.getByRole('combobox', { name: 'Vehículo' }).click();
  await page.getByRole('option', { name: 'P-102 · DEF-5678 (coche)' }).click();
  await page.getByRole('combobox', { name: 'Agregar custodio' }).click();
  await page.getByRole('option', { name: 'María Torres' }).click();
  // Cada custodio elegido es un botón que lo quita.
  await expect(page.getByRole('button', { name: 'Quitar a María Torres' })).toBeVisible();
  await page.getByRole('button', { name: 'Crear unidad' }).click();

  await expect(page.getByText('Unidad creada.')).toBeVisible();

  // La unidad nueva es la última del roster: avanza de página hasta encontrarla. `Pagination` de la
  // librería rotula en inglés ("Next page") y no muestra el número de página (`showInfo={false}`).
  const fila = roster.getByRole('row', { name: /P-102 · DEF-5678/ });
  const siguiente = page.getByRole('button', { name: /Next page|Página siguiente/ });
  for (let pagina = 2; pagina <= 5; pagina++) {
    if (await fila.isVisible()) break;
    if (!(await siguiente.isEnabled())) break;
    await siguiente.click();
    await fila.waitFor({ timeout: 8_000 }).catch(() => undefined);
  }
  await expect(fila).toContainText('María Torres');
});
