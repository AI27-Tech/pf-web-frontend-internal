import { defineConfig, devices } from '@playwright/test';

// Puerto propio (distinto del 4173 del portal cliente) para no chocar si ambos
// previews corren a la vez en una misma maquina.
const PORT = 4174;

export default defineConfig({
  testDir: './e2e',
  // `support/` son helpers, no especificaciones.
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  reporter: process.env['CI'] ? 'github' : 'list',
  // El bundle mock espera 2.5 s en cada petición de la API (LATENCY_MS en src/mocks/browser.ts).
  // Con los 5 s por defecto, un flujo de login más lista más refresh no alcanza a terminar. Con 15 s
  // fallaban a veces las pantallas que cargan en cadena (sesión, alcance y detalle) cuando
  // corrían varias pruebas en paralelo (`fullyParallel`; el proyecto es solo chromium).
  expect: { timeout: 30_000 },
  // Los flujos de varias pantallas encadenan decenas de peticiones de 2.5 s cada una; con los 30 s
  // por defecto un flujo como asignar escolta y marcar apto queda a un par de segundos del corte.
  // Costo: en CI, con 2 reintentos, una prueba colgada tarda hasta unos 270 s en fallar (90 s x 3), y
  // esto rige también para los e2e anteriores a este ajuste.
  timeout: 90_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  /*
   * Los e2e corren contra el bundle de produccion construido EN MODO MOCK, para que la
   * app sea comprobable sin backend. Sin `--mode mock` el bundle no incluye msw.
   *
   * `npx` resuelve el binario local sin depender de que gestor de paquetes este en PATH.
   */
  webServer: {
    command: `npx vite build --mode mock && npx vite preview --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: !process.env['CI'],
    timeout: 180_000,
  },
});
