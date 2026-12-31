/*
 * Flujos del Monitorista sobre un viaje en curso, contra el bundle mock: avance de estado, ETA,
 * ficha técnica y notas e incidencias en la línea de tiempo del histórico. Cada prueba parte de
 * la misma semilla (contexto nuevo de Playwright, `localStorage` vacío).
 *
 * Semilla usada (src/mocks/almacen-viajes.ts): VJ-1006 en recorrido con una emergencia en
 * atención; VJ-1001 en recorrido con ficha confirmada, una nota y una estadía abierta.
 */
import { expect, test } from '@playwright/test';
import { elegirHora, fechaEnDias, teclearFecha } from './support/formularios';
import { entrarA } from './support/sesion';

test('avanza el estado de un viaje en recorrido a arribo a destino', async ({ page }) => {
  await entrarA(page, 'monitorista', '/viajes/VJ-1006');
  await expect(page.getByText('En recorrido', { exact: true }).first()).toBeVisible();

  await page.getByRole('button', { name: 'Avanzar a: Arribo a destino' }).click();

  await expect(page.getByText('Estado del viaje actualizado: Arribo a destino.')).toBeVisible();
  await expect(page.getByText('Arribo a destino', { exact: true }).first()).toBeVisible();
});

test('fija el ETA manual de un viaje', async ({ page }) => {
  await entrarA(page, 'monitorista', '/viajes/VJ-1006');
  await expect(page.getByText('Sin ETA')).toBeVisible();

  await page.getByRole('button', { name: 'Editar ETA' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Fijar ETA manual' });
  await teclearFecha(dialogo.getByRole('combobox'), fechaEnDias(1));
  await elegirHora(page, dialogo.getByRole('button', { name: 'Abrir horas' }), '21', '15');
  await dialogo.getByRole('button', { name: 'Guardar ETA' }).click();

  await expect(page.getByText('ETA actualizado correctamente')).toBeVisible();
  await expect(page.getByText('Sin ETA')).toHaveCount(0);
});

test('edita la ficha técnica y el cambio se ve en la ficha', async ({ page }) => {
  await entrarA(page, 'monitorista', '/viajes/VJ-1001/ficha');
  await expect(page.getByText('ABC-123', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Editar ficha' }).click();
  const dialogo = page.getByRole('dialog', { name: 'Editar ficha técnica' });
  await dialogo.getByLabel('Placas').fill('ZZZ-999');
  await dialogo.getByRole('button', { name: 'Guardar ficha' }).click();

  await expect(dialogo).toBeHidden();
  await expect(page.getByText('ZZZ-999')).toBeVisible();
  await expect(page.getByText('ABC-123', { exact: true })).toHaveCount(0);
});

test('registra una nota y una incidencia en el histórico', async ({ page }) => {
  await entrarA(page, 'monitorista', '/viajes/VJ-1001/historico');
  await expect(page.getByText('Unidad en tránsito hacia el destino.')).toBeVisible();

  await page.getByRole('button', { name: 'Nueva nota' }).click();
  const nota = page.getByRole('dialog', { name: 'Nueva nota de bitácora' });
  await nota.getByLabel('Nueva nota de bitácora').fill('Relevo de custodia en caseta.');
  await nota.getByRole('button', { name: 'Registrar nota' }).click();
  await expect(nota).toBeHidden();
  await expect(page.getByText('Relevo de custodia en caseta.')).toBeVisible();

  await page.getByRole('button', { name: 'Marcar incidencia' }).click();
  const incidencia = page.getByRole('dialog', { name: 'Marcar incidencia' });
  await incidencia.getByLabel('Tipo interno').fill('Falla mecánica');
  await incidencia.getByRole('button', { name: 'Marcar incidencia' }).click();
  await expect(incidencia).toBeHidden();
  const abiertas = page.getByRole('region', { name: 'Incidencias abiertas' });
  await expect(abiertas.getByText('Falla mecánica')).toBeVisible();
  // La incidencia también tiene su punto en la línea de tiempo, el primero por ser la más reciente.
  const linea = page.getByRole('list', { name: 'Histórico del viaje' });
  await expect(linea.getByRole('listitem').first()).toContainText('Falla mecánica');
});
