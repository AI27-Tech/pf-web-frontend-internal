import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, screen } from '@testing-library/react';
import fc from 'fast-check';
import { iniciarServidor, reiniciarEntorno, renderizar, servidor } from './soporte';

vi.mock('@/context/SessionContext', async () => (await import('./soporte')).sesionFalsa);
beforeAll(iniciarServidor);
afterEach(() => {
  cleanup();
  reiniciarEntorno();
});
afterAll(() => servidor.close());
import { FilaSugerencias } from '@/features/catalogos/enlaceMotive/FilaSugerencias';

/*
 * Propiedad 6 (E2-T12, R7.5): para todo elemento con sugerencias: [], la fila no usa tono de
 * alerta y ofrece la elección manual.
 */
const fila = fc.record({
  fuente: fc.constant('motive'),
  vehicle_id: fc.stringMatching(/^MTV-[0-9]{4}$/),
  number: fc.option(fc.stringMatching(/^[A-Z][0-9]{3,4}$/), { nil: null }),
  vin: fc.constant(null),
  primera_muestra_en: fc.constant('2026-12-01T08:00:00Z'),
  ultima_muestra_en: fc.constant('2026-12-08T08:00:00Z'),
  sugerencias: fc.constant([] as { vehiculo_id: string; economico: string }[]),
});

describe('Propiedad 6 — sugerencias vacío no es error', () => {
  it('ofrece elegir vehículo sin alerta', () => {
    fc.assert(
      fc.property(fila, (f) => {
        const { container } = renderizar(
          <FilaSugerencias
            fila={f}
            vehiculos={[]}
            enlacesVigentes={[]}
            enviando={false}
            onConfirmar={() => undefined}
          />,
        );
        expect(screen.getByRole('button', { name: /^Enlazar / })).toBeDisabled();
        expect(screen.queryByRole('alert')).toBeNull();
        expect(container.querySelector('[class*="danger"], [class*="alert"]')).toBeNull();
        cleanup();
      }),
      { numRuns: 25 },
    );
  });
});
