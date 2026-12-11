import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';

// Las pruebas corren con una zona del navegador fija y distinta de la del panel
// (`America/Mexico_City`, DEC-156 #6): así no dependen de la máquina y cualquier conversión que
// use la zona del navegador en lugar de la del panel falla en la suite. Solo aplica a Vitest.
if (process.env.VITEST) process.env.TZ = 'Asia/Tokyo';

export default defineConfig(({ mode }) => ({
  // El worker de MSW vive en `public-mock/`, no en `public/`: Vite copia al build todo lo que
  // hay en `publicDir`, y el worker no debe llegar a producción. Solo `--mode mock` lo sirve
  // y lo copia (`dev:mock`, `build:mock` y la prueba e2e). `public/` queda para estáticos reales.
  publicDir: mode === 'mock' ? 'public-mock' : 'public',
  plugins: [
    // El plugin del router genera routeTree.gen.ts desde src/routes/. Va antes de react().
    tanstackRouter({
      target: 'react',
      routesDirectory: './src/routes',
      generatedRouteTree: './src/routeTree.gen.ts',
      autoCodeSplitting: true,
    }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    // Playwright vive en e2e/ y lo corre su propio runner.
    include: ['tests/**/*.test.{ts,tsx}', 'src/**/*.test.{ts,tsx}'],
  },
}));
