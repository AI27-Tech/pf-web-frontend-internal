/*
 * Tarjeta #40, contra el bundle mock: las raíces de sección redirigen a su pantalla real
 * (sin el 404 visual que causó `beforeLoad` en `/_private/index.tsx`) y «Reportes» se ve en el
 * menú sin navegar. La sesión vive solo en memoria, así que se entra por
 * `/login?redirect=<destino>` y no con un `goto` posterior.
 */
import { expect, test, type Page } from '@playwright/test';

async function entrar(page: Page, usuario: string, destino: string): Promise<void> {
  await page.goto(`/login?redirect=${destino}`);
  await page.getByPlaceholder('nombre@empresa.com').fill(usuario);
  await page.getByPlaceholder('••••••••').fill('demo1234');
  await page.getByPlaceholder('Código de 6 dígitos').fill('123456');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
}

test('/monitoreo lleva al dashboard de monitoreo y no queda en blanco', async ({ page }) => {
  await entrar(page, 'monitorista@demo.ai27', '/monitoreo');

  await expect(page).toHaveURL(/\/monitoreo\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'Dashboard de Monitoreo' })).toBeVisible();
  await expect(page.getByText('Not Found')).toHaveCount(0);
});

test('/jefe-operativo lleva al panel del Jefe Operativo y no queda en blanco', async ({ page }) => {
  await entrar(page, 'operador@demo.ai27', '/jefe-operativo');

  await expect(page).toHaveURL(/\/jefe-operativo\/panel$/);
  await expect(page.getByRole('heading', { name: 'Pendientes' })).toBeVisible();
  await expect(page.getByText('Not Found')).toHaveCount(0);
});

test('Reportes se ve en el menú, deshabilitado y con su texto como título, y no navega', async ({
  page,
}) => {
  await entrar(page, 'monitorista@demo.ai27', '/monitoreo');
  await expect(page).toHaveURL(/\/monitoreo\/dashboard$/);

  const reportes = page.getByRole('button', { name: /Reportes/ });
  await expect(reportes).toBeVisible();
  await expect(reportes).toHaveAttribute('aria-disabled', 'true');
  await expect(reportes).toHaveAttribute('title', 'Reportes en proceso de construcción');

  // Playwright no hace clic en elementos con `aria-disabled`; se fuerza para comprobar que no navega.
  await reportes.click({ force: true });
  await expect(page).toHaveURL(/\/monitoreo\/dashboard$/);
});
