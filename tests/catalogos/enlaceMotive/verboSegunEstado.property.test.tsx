import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
import { EnlaceMotiveDialog } from '@/features/catalogos/enlaceMotive/EnlaceMotiveDialog';
import type { Vehiculo } from '@/lib/contracts/catalogos';

/*
 * Propiedad 3 (E2-T12, R4.3, R5.3): con vigente === null la acción usa POST; con
 * vigente !== null usa PUT, nunca al revés.
 */
const vehiculo: Vehiculo = {
  id: 'VEH-2003',
  version: 1,
  tipo: 'coche',
  economico: 'P-102',
  placas: 'DEF-5678',
  estado: 'activa',
};

describe('Propiedad 3 — verbo según el estado', () => {
  it('POST sin enlace vigente y PUT con enlace vigente', async () => {
    await fc.assert(
      fc.asyncProperty(fc.boolean(), async (conEnlace) => {
        reiniciarEntorno();
        servidor.use(
          http.get(ruta('/vehiculos/:id/enlace-motive'), () =>
            HttpResponse.json({
              vehiculo_id: vehiculo.id,
              vigente: conEnlace
                ? {
                    id: 'ENL-x',
                    fuente: 'motive',
                    vehicle_id: 'MTV-0099',
                    vehiculo_id: vehiculo.id,
                    vigente_desde: '2026-12-01T08:00:00Z',
                    vigente_hasta: null,
                    causa_cierre: null,
                  }
                : null,
              historia: [],
            }),
          ),
        );
        peticiones.length = 0;
        renderizar(
          <EnlaceMotiveDialog
            vehiculo={vehiculo}
            onCerrar={() => undefined}
            onAviso={() => undefined}
          />,
        );
        const dialogo = await screen.findByRole('dialog');
        await within(dialogo).findByRole('combobox');
        await userEvent.click(within(dialogo).getByRole('combobox'));
        await userEvent.click(await screen.findByRole('option', { name: /MTV-1002/ }));
        await userEvent.click(
          within(dialogo).getByRole('button', { name: conEnlace ? 'Cambiar' : 'Enlazar' }),
        );
        if (conEnlace)
          await userEvent.click(await screen.findByRole('button', { name: 'Sí, cambiar enlace' }));
        await waitFor(() =>
          expect(
            peticiones.some((p) => p.ruta.endsWith('/enlace-motive') && p.metodo !== 'GET'),
          ).toBe(true),
        );
        const escrituras = peticiones.filter(
          (p) => p.ruta.endsWith('/enlace-motive') && p.metodo !== 'GET',
        );
        expect(escrituras.map((p) => p.metodo)).toEqual([conEnlace ? 'PUT' : 'POST']);
        cleanup();
      }),
      { numRuns: 4 },
    );
  });
});

void EnlaceMotiveDialog;
