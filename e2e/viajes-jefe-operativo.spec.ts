/*
 * Flujos del Jefe Operativo sobre viajes, contra el bundle mock: crear, asignar escolta, marcar
 * apto y cerrar. Cada prueba es independiente: el almacén del mock vive en el `localStorage` del
 * contexto de Playwright, que es nuevo en cada prueba, y parte de la misma semilla.
 *
 * Semilla usada (src/mocks/almacen-viajes.ts): VJ-1002 aprobado sin escolta, VJ-1003 asignado,
 * VJ-1004 en arribo a destino.
 */
import { expect, test } from '@playwright/test';
import { elegirHora, fechaEnDias, marcar, teclearFecha } from './support/formularios';
import { entradaMenu, entrarA } from './support/sesion';

test('crea un viaje por Operación, abre su detalle y aparece en la bandeja como aprobado', async ({
  page,
}) => {
  await entrarA(page, 'operador', '/viajes/crear');

  await page.getByRole('combobox', { name: 'Cliente' }).click();
  await page.getByRole('option', { name: 'Cliente Norte' }).click();
  await page.getByLabel('Origen').fill('Planta Toluca');
  await page.getByLabel('Destino final').fill('Puerto de Veracruz');
  await page.getByRole('textbox', { name: /^Número de envío\s*(\(opcional\))?$/ }).fill('ENV-77');
  await page.getByRole('button', { name: 'Tipo de escolta' }).click();
  await page.getByRole('option', { name: 'Patrulla', exact: true }).click();
  await teclearFecha(page.getByLabel('Fecha del servicio'), fechaEnDias(5));
  await elegirHora(page, page.getByRole('button', { name: 'Abrir horas' }), '10', '30', 'AM');

  await page.getByRole('button', { name: 'Confirmar creación' }).click();

  await expect(page).toHaveURL(/\/viajes\/VJ-\d+$/);
  await expect(page.getByText('Viaje creado.', { exact: true })).toBeVisible();
  await expect(page.getByText('Envío: ENV-77')).toBeVisible();
  await expect(page.getByText('¿Salir sin enviar?')).toHaveCount(0);
  const id = new URL(page.url()).pathname.split('/').at(-1) ?? '';

  await entradaMenu(page, 'Viajes').click();
  const fila = page.getByRole('row', { name: new RegExp(id) });
  await expect(fila).toContainText('Cliente Norte');
  await expect(fila).toContainText(/aprobado/i);
});

test('asigna escolta a un viaje aprobado y lo marca apto para salida', async ({ page }) => {
  await entrarA(page, 'operador', '/viajes/VJ-1002');
  await expect(page.getByText('Detalle del Viaje: VJ-1002')).toBeVisible();
  await expect(page.getByText('Aprobado', { exact: true }).first()).toBeVisible();

  await page.getByRole('button', { name: 'Asignar escolta' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Asignar escolta' });
  // P-107 es una de las unidades sin reserva en la semilla (P-103 ya está con VJ-1003).
  const unidad = dialogo.getByRole('row', { name: /P-107 · JKL-0012/ });
  await marcar(unidad);
  await dialogo.getByRole('button', { name: 'Confirmar asignación' }).click();

  await expect(dialogo).toBeHidden();
  await expect(page.getByText('Asignado', { exact: true }).first()).toBeVisible();

  await page.getByRole('button', { name: 'Avanzar a: Apto para salida' }).click();
  await expect(page.getByText('Estado del viaje actualizado: Apto para salida.')).toBeVisible();
  await expect(page.getByText('Apto para salida', { exact: true }).first()).toBeVisible();
});

test('cierra el servicio de un viaje en arribo a destino y queda cerrado en la bandeja', async ({
  page,
}) => {
  await entrarA(page, 'operador', '/viajes/VJ-1004');
  await page.getByRole('button', { name: 'Cerrar servicio' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Cerrar servicio' });
  await dialogo.getByRole('button', { name: 'Motivo de cierre' }).click();
  await page.getByRole('option', { name: 'Cierre normal' }).click();
  await dialogo.getByRole('button', { name: 'Confirmar cierre' }).click();

  await expect(dialogo).toBeHidden();
  await expect(page.getByText('Cerrado', { exact: true }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Cerrar servicio' })).toHaveCount(0);

  await entradaMenu(page, 'Viajes').click();
  await expect(page.getByRole('row', { name: /VJ-1004/ })).toContainText(/cerrado/i);
});

test('cierra por incidencia un viaje que tiene una incidencia abierta', async ({ page }) => {
  await entrarA(page, 'operador', '/viajes/VJ-1010');
  await expect(page.getByText(/Incidencia abierta desde/)).toBeVisible();

  await page.getByRole('button', { name: 'Cerrar servicio' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Cerrar servicio' });
  // El motivo ya viene fijado en «Cierre por incidencia» porque el viaje tiene una abierta.
  await expect(dialogo.getByRole('button', { name: 'Motivo de cierre' })).toContainText(
    'Cierre por incidencia',
  );
  await dialogo.getByRole('button', { name: 'Confirmar cierre' }).click();

  await expect(dialogo).toBeHidden();
  await expect(page.getByText('Cerrado', { exact: true }).first()).toBeVisible();
});
