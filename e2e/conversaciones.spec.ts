/*
 * Conversaciones con el cliente, contra el bundle mock (DEC-046, DEC-152 #11): el Ejecutivo
 * reclama una conversación del pool y responde; el Supervisor la lee sin poder atenderla.
 *
 * Semilla usada (src/mocks/directorio.ts y handlers): seis conversaciones; la primera, de
 * Cliente Norte (VJ-1001), está en el pool.
 */
import { expect, test } from '@playwright/test';
import { entrarA } from './support/sesion';

test('el Ejecutivo reclama una conversación del pool y envía un mensaje', async ({ page }) => {
  await entrarA(page, 'ejecutivo', '/conversaciones');
  await page.getByRole('button', { name: /Cliente Norte\s*En el pool/ }).click();
  await expect(
    page.getByRole('region', { name: 'Conversación abierta' }).getByText('En el pool'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enviar mensaje' })).toBeDisabled();

  await page.getByRole('button', { name: 'Reclamar' }).click();
  await expect(page.getByRole('button', { name: 'Reclamar' })).toHaveCount(0);

  await page.getByRole('textbox', { name: 'Mensaje' }).fill('Confirmado, la unidad ya salió.');
  await page.getByRole('button', { name: 'Enviar mensaje' }).click();
  await expect(page.getByText('Confirmado, la unidad ya salió.')).toBeVisible();
});

test('el Supervisor lee una conversación en solo lectura, sin reclamar ni responder', async ({
  page,
}) => {
  await entrarA(page, 'supervisor', '/conversaciones');
  await page.getByRole('button', { name: /Cliente Norte\s*En el pool/ }).click();

  await expect(page.getByText('Buenos días, ¿ya salió la unidad?')).toBeVisible();
  await expect(
    page.getByText('Solo lectura: tu rol consulta la conversación, no la atiende.'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reclamar' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Enviar mensaje' })).toHaveCount(0);
});
