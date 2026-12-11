/*
 * /monitoreo y /jefe-operativo no tienen pantalla propia: deben llevar a su pantalla real
 * (dashboard de monitoreo y panel del Jefe Operativo) y no quedar en blanco.
 *
 * Carga el árbol de rutas real con un historial en memoria. La guarda de /_private lee la sesión
 * del TokenStore, así que se simula una sesión cargada.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryHistory, createRouter } from '@tanstack/react-router';
import { routeTree } from '@/routeTree.gen';

vi.mock('@/lib/api/tokenStore', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/api/tokenStore')>();
  return {
    ...original,
    tokenStore: { ...original.tokenStore, cargar: () => ({ accessToken: 'token-de-prueba' }) },
  };
});

async function cargarEn(ruta: string): Promise<string> {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [ruta] }),
  });
  await router.load();
  return router.state.location.pathname;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('raíces de sección sin pantalla propia', () => {
  it.each([
    ['/monitoreo', '/monitoreo/dashboard'],
    ['/monitoreo/', '/monitoreo/dashboard'],
    ['/jefe-operativo', '/jefe-operativo/panel'],
    ['/jefe-operativo/', '/jefe-operativo/panel'],
  ])('%s redirige a %s', async (origen, destino) => {
    expect(await cargarEn(origen)).toBe(destino);
  });

  it('las pantallas reales no se redirigen', async () => {
    expect(await cargarEn('/monitoreo/dashboard')).toBe('/monitoreo/dashboard');
    expect(await cargarEn('/jefe-operativo/panel')).toBe('/jefe-operativo/panel');
  });
});
