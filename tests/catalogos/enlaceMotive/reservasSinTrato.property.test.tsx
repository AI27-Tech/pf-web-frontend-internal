import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fc from 'fast-check';
import { http, HttpResponse } from 'msw';
import { EnlaceMotiveDialog } from '@/features/catalogos/enlaceMotive/EnlaceMotiveDialog';
import { ordenSinEnlazar } from '@/features/catalogos/enlaceMotive/ordenSinEnlazar';
import type { Vehiculo } from '@/lib/contracts/catalogos';
import { iniciarServidor, reiniciarEntorno, renderizar, ruta, servidor } from './soporte';

vi.mock('@/context/SessionContext', async () => (await import('./soporte')).sesionFalsa);
beforeAll(iniciarServidor);
afterEach(() => {
  cleanup();
  reiniciarEntorno();
});
afterAll(() => servidor.close());

/*
 * Propiedad 9 (E2-T12, R7.11): mientras B-6 siga abierta, ningún elemento se separa, se oculta ni se
 * marca por su vehicle_id o su number. B2710 y B2711 se ven como cualquier otro sin sugerencias.
 */
const vehiculo: Vehiculo = {
  id: 'VEH-2003',
  version: 1,
  tipo: 'coche',
  economico: 'P-102',
  placas: 'DEF-5678',
  estado: 'activa',
};
const elemento = (vehicle_id: string, number: string) => ({
  fuente: 'motive',
  vehicle_id,
  number,
  vin: null,
  primera_muestra_en: '2026-12-01T08:00:00Z',
  ultima_muestra_en: '2026-12-08T08:00:00Z',
  sugerencias: [] as { vehiculo_id: string; economico: string }[],
});

describe('Propiedad 9 — reservas sin trato especial', () => {
  it('B2710 y B2711 aparecen en el selector como cualquier otro, sin marca', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.uniqueArray(fc.stringMatching(/^B[0-9]{4}$/), { maxLength: 4 }),
        async (otros) => {
          const numeros = [...new Set([...otros, 'B2710', 'B2711'])];
          reiniciarEntorno();
          servidor.use(
            http.get(ruta('/vehiculos-motive/sin-enlazar'), () =>
              HttpResponse.json({
                items: numeros.map((n, i) => elemento(`MTV-${String(i).padStart(4, '0')}`, n)),
                cursor_siguiente: null,
              }),
            ),
          );
          renderizar(
            <EnlaceMotiveDialog
              vehiculo={vehiculo}
              onCerrar={() => undefined}
              onAviso={() => undefined}
            />,
          );
          const dialogo = await screen.findByRole('dialog');
          await userEvent.click(await within(dialogo).findByRole('combobox'));
          const opciones = await screen.findAllByRole('option');
          expect(opciones).toHaveLength(numeros.length);
          for (const reserva of ['B2710', 'B2711']) {
            const opcion = opciones.find((o) => o.textContent?.startsWith(reserva));
            expect(opcion).toBeDefined();
            expect(opcion?.textContent).not.toMatch(/Sugerido|reserva/i);
          }
          cleanup();
        },
      ),
      { numRuns: 6 },
    );
  });

  it('el orden conserva a las reservas dentro de la lista', () => {
    fc.assert(
      fc.property(fc.array(fc.stringMatching(/^B[0-9]{4}$/), { maxLength: 10 }), (numeros) => {
        const items = [...numeros, 'B2710', 'B2711'].map((number) => ({ number }));
        const salida = ordenSinEnlazar(items);
        expect(salida).toHaveLength(items.length);
        expect(salida.map((s) => s.number)).toEqual(expect.arrayContaining(['B2710', 'B2711']));
      }),
      { numRuns: 50 },
    );
  });
});
