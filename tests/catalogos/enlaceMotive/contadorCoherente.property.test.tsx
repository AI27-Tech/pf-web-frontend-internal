import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, screen, waitFor } from '@testing-library/react';
import fc from 'fast-check';
import { http, HttpResponse } from 'msw';
import {
  iniciarServidor,
  peticiones,
  reiniciarEntorno,
  renderizar,
  ruta,
  servidor,
} from './soporte';

vi.mock('@/context/SessionContext', async () => (await import('./soporte')).sesionFalsa);
beforeAll(iniciarServidor);
afterEach(() => {
  cleanup();
  reiniciarEntorno();
});
afterAll(() => servidor.close());
import { ContadorSinEnlazar } from '@/features/catalogos/enlaceMotive/ContadorSinEnlazar';

/*
 * Propiedad 8 (E2-T12, R11): el contador muestra exactamente el número de elementos, en tono
 * neutro, y nunca durante la carga ni ante un error.
 */
const elemento = (i: number) => ({
  fuente: 'motive',
  vehicle_id: `MTV-${String(i).padStart(4, '0')}`,
  number: null,
  vin: null,
  primera_muestra_en: '2026-12-01T08:00:00Z',
  ultima_muestra_en: '2026-12-08T08:00:00Z',
  sugerencias: [],
});

describe('Propiedad 8 — contador coherente', () => {
  it('muestra N sin enlazar, en tono neutro', async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 0, max: 8 }), async (n) => {
        servidor.use(
          http.get(ruta('/vehiculos-motive/sin-enlazar'), () =>
            HttpResponse.json({
              items: Array.from({ length: n }, (_, i) => elemento(i)),
              cursor_siguiente: null,
            }),
          ),
        );
        const { container } = renderizar(<ContadorSinEnlazar />);
        expect(container.textContent).toBe('');
        const texto = await screen.findByText(`${n} sin enlazar`);
        expect(texto.className).toMatch(/neutral/);
        expect(texto.className).not.toMatch(/alert|danger|warning/);
        cleanup();
      }),
      { numRuns: 8 },
    );
  });

  it('no muestra nada si la lista falla', async () => {
    servidor.use(
      http.get(ruta('/vehiculos-motive/sin-enlazar'), () =>
        HttpResponse.json({ codigo: 'x', mensaje: 'x' }, { status: 500 }),
      ),
    );
    const { container } = renderizar(<ContadorSinEnlazar />);
    await waitFor(() => expect(peticiones.some((p) => p.ruta.endsWith('/sin-enlazar'))).toBe(true));
    await new Promise((r) => setTimeout(r, 50));
    expect(container.textContent).toBe('');
  });
});
