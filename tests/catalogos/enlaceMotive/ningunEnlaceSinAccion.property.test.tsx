import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, screen, within } from '@testing-library/react';
import fc from 'fast-check';
import { http, HttpResponse } from 'msw';
import { EnlaceMotiveDialog } from '@/features/catalogos/enlaceMotive/EnlaceMotiveDialog';
import type { Vehiculo } from '@/lib/contracts/catalogos';
import type { VehiculoMotiveSinEnlazar } from '@/lib/contracts/enlacesMotive';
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

/*
 * Propiedad 1 (E2-T12, R4, R7.6): para toda lista de vehículos de Motive sin enlazar, mientras la
 * persona no active «Enlazar» ni «Cambiar», no hay llamadas de crear ni de cambiar. Ninguna
 * sugerencia se aplica sola.
 */
const vehiculo: Vehiculo = {
  id: 'VEH-2003',
  version: 1,
  tipo: 'coche',
  economico: 'P-102',
  placas: 'DEF-5678',
  estado: 'activa',
};
const sugerencia = fc.record({
  vehiculo_id: fc.constantFrom('VEH-2003', 'VEH-2013'),
  economico: fc.constant('P-102'),
});
const fila = fc.record({
  fuente: fc.constant('motive'),
  vehicle_id: fc.stringMatching(/^MTV-[0-9]{4}$/),
  number: fc.option(fc.stringMatching(/^[A-Z][0-9]{3,4}$/), { nil: null }),
  vin: fc.constant(null),
  primera_muestra_en: fc.constant('2026-12-01T08:00:00Z'),
  ultima_muestra_en: fc.constant('2026-12-08T08:00:00Z'),
  sugerencias: fc.array(sugerencia, { maxLength: 3 }),
});
const lista = fc.uniqueArray(fila, { selector: (f) => f.vehicle_id, minLength: 1, maxLength: 4 });

describe('Propiedad 1 — ningún enlace sin acción', () => {
  it('no envía POST ni PUT al abrir el modal, tenga o no sugerencias', async () => {
    await fc.assert(
      fc.asyncProperty(lista, async (items: VehiculoMotiveSinEnlazar[]) => {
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
        await within(dialogo).findByRole('combobox');
        expect(peticiones.some((p) => p.ruta.endsWith('/sin-enlazar'))).toBe(true);
        expect(within(dialogo).getByRole('button', { name: 'Enlazar' })).toBeDisabled();
        expect(peticiones.filter((p) => p.metodo === 'POST' || p.metodo === 'PUT')).toEqual([]);
        cleanup();
      }),
      { numRuns: 8 },
    );
  });
});
