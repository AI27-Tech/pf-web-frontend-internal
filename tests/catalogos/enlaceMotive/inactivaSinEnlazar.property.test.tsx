import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, screen, within } from '@testing-library/react';
import fc from 'fast-check';
import { http, HttpResponse } from 'msw';
import { iniciarServidor, reiniciarEntorno, renderizar, ruta, servidor } from './soporte';

vi.mock('@/context/SessionContext', async () => (await import('./soporte')).sesionFalsa);
beforeAll(iniciarServidor);
afterEach(() => {
  cleanup();
  reiniciarEntorno();
});
afterAll(() => servidor.close());
import { EnlaceMotiveDialog } from '@/features/catalogos/enlaceMotive/EnlaceMotiveDialog';
import type { Vehiculo } from '@/lib/contracts/catalogos';

/*
 * Propiedad 7 (E2-T12, R4.5): un vehículo inactiva nunca muestra «Enlazar» ni «Cambiar», sea cual
 * sea su historia.
 */
const vehiculo: Vehiculo = {
  id: 'VEH-2004',
  version: 1,
  tipo: 'coche',
  economico: 'P-090',
  placas: 'GHI-0001',
  estado: 'inactiva',
};
const causa = fc.constantFrom('cambio', 'quitado', 'baja_vehiculo', 'otra');
const historia = fc.array(causa, { maxLength: 4 }).map((causas) =>
  causas.map((c, i) => ({
    id: `ENL-H${i}`,
    fuente: 'motive',
    vehicle_id: `MTV-9${i}`,
    vehiculo_id: vehiculo.id,
    vigente_desde: '2026-10-01T08:00:00Z',
    vigente_hasta: '2026-11-01T08:00:00Z',
    causa_cierre: c,
  })),
);

describe('Propiedad 7 — vehículo inactiva sin enlazar', () => {
  it('no ofrece Enlazar, Cambiar ni selector', async () => {
    await fc.assert(
      fc.asyncProperty(historia, async (h) => {
        servidor.use(
          http.get(ruta('/vehiculos/:id/enlace-motive'), () =>
            HttpResponse.json({ vehiculo_id: vehiculo.id, vigente: null, historia: h }),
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
        await within(dialogo).findByText('Sin enlazar');
        expect(within(dialogo).queryByRole('button', { name: 'Enlazar' })).toBeNull();
        expect(within(dialogo).queryByRole('button', { name: 'Cambiar' })).toBeNull();
        expect(within(dialogo).queryByRole('combobox')).toBeNull();
        cleanup();
      }),
      { numRuns: 8 },
    );
  });
});
