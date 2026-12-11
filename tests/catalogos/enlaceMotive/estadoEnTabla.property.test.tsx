import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import fc from 'fast-check';
import { http, HttpResponse } from 'msw';
import { Catalogos } from '@/features/catalogos/Catalogos';
import { iniciarServidor, reiniciarEntorno, renderizar, ruta, servidor } from './soporte';

vi.mock('@/context/SessionContext', async () => (await import('./soporte')).sesionFalsa);
beforeAll(iniciarServidor);
afterEach(() => {
  cleanup();
  reiniciarEntorno();
});
afterAll(() => servidor.close());

/*
 * Propiedad 8 (E2-T12, R2, R3): el estado que la tabla muestra por vehículo coincide con los enlaces
 * vigentes que devuelve el `bff`: «Enlazado» con su `vehicle_id` si lo tiene y «Sin enlazar», en
 * tono neutro, si no. Un vehículo inactivo siempre es «No aplica».
 */
// Vehículos `activa` de la primera página de la tabla mock.
const ACTIVOS: readonly { id: string; economico: string }[] = [
  { id: 'VEH-2001', economico: 'P-101' },
  { id: 'VEH-2002', economico: 'M-07' },
  { id: 'VEH-2003', economico: 'P-102' },
  { id: 'VEH-2005', economico: 'P-103' },
];
const enlazados = fc.subarray([...ACTIVOS]);

describe('Propiedad 8 — estado coherente en la tabla', () => {
  it('muestra Enlazado o Sin enlazar según los enlaces vigentes', async () => {
    await fc.assert(
      fc.asyncProperty(enlazados, async (conEnlace) => {
        reiniciarEntorno();
        servidor.use(
          http.get(ruta('/enlaces-motive'), () =>
            HttpResponse.json({
              items: conEnlace.map((v, i) => ({
                id: `ENL-P${i}`,
                fuente: 'motive',
                vehicle_id: `MTV-P${i}`,
                vehiculo_id: v.id,
                vigente_desde: '2026-12-01T08:00:00Z',
                vigente_hasta: null,
                causa_cierre: null,
              })),
              cursor_siguiente: null,
            }),
          ),
        );
        renderizar(<Catalogos />);
        await screen.findByText('P-101');
        await waitFor(() => {
          for (const v of ACTIVOS) {
            const fila = screen.getByText(v.economico).closest('tr') as HTMLElement;
            const indice = conEnlace.findIndex((c) => c.id === v.id);
            if (indice >= 0) {
              expect(within(fila).getByText('Enlazado')).toBeInTheDocument();
              expect(within(fila).getByText(`MTV-P${indice}`)).toBeInTheDocument();
            } else {
              const estado = within(fila).getByText('Sin enlazar');
              expect(estado.className).toMatch(/neutral/);
              expect(estado.className).not.toMatch(/alert|danger|warning/);
            }
          }
        });
        const inactivo = screen.getByText('P-090').closest('tr') as HTMLElement;
        expect(within(inactivo).getByText('No aplica')).toBeInTheDocument();
        cleanup();
      }),
      { numRuns: 6 },
    );
  });
});
