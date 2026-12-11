import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, screen, within } from '@testing-library/react';
import fc from 'fast-check';
import { http, HttpResponse } from 'msw';
import { EnlaceMotiveDialog } from '@/features/catalogos/enlaceMotive/EnlaceMotiveDialog';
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
 * Propiedad 6 (E2-T12, R7.5): para todo vehículo sin sugerencias de Motive (`sugerencias: []` en
 * todos los elementos), el modal no usa tono de alerta ni marca opciones como «Sugerido» y ofrece
 * la elección manual.
 */
const vehiculo: Vehiculo = {
  id: 'VEH-2003',
  version: 1,
  tipo: 'coche',
  economico: 'P-102',
  placas: 'DEF-5678',
  estado: 'activa',
};
const fila = fc.record({
  fuente: fc.constant('motive'),
  vehicle_id: fc.stringMatching(/^MTV-[0-9]{4}$/),
  number: fc.option(fc.stringMatching(/^[A-Z][0-9]{3,4}$/), { nil: null }),
  vin: fc.constant(null),
  primera_muestra_en: fc.constant('2026-12-01T08:00:00Z'),
  ultima_muestra_en: fc.constant('2026-12-08T08:00:00Z'),
  sugerencias: fc.constant([] as { vehiculo_id: string; economico: string }[]),
});
const lista = fc.uniqueArray(fila, { selector: (f) => f.vehicle_id, minLength: 1, maxLength: 4 });

describe('Propiedad 6 — sugerencias vacío no es error', () => {
  it('ofrece elegir vehículo sin alerta ni marca «Sugerido»', async () => {
    await fc.assert(
      fc.asyncProperty(lista, async (items) => {
        reiniciarEntorno();
        servidor.use(
          http.get(ruta('/vehiculos-motive/sin-enlazar'), () =>
            HttpResponse.json({ items, cursor_siguiente: null }),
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
        const selector = await within(dialogo).findByRole('combobox');
        expect(selector).toBeEnabled();
        expect(within(dialogo).queryByRole('alert')).toBeNull();
        expect(within(dialogo).queryByText(/Motive reporta/)).toBeNull();
        expect(dialogo.textContent).not.toMatch(/Sugerido/);
        cleanup();
      }),
      { numRuns: 8 },
    );
  });
});
