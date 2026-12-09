import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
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
import { ordenSinEnlazar } from '@/features/catalogos/enlaceMotive/ordenSinEnlazar';

/*
 * Propiedad 9 (E2-T12, R7.11): mientras B-6 siga abierta, ningún elemento se separa, se oculta ni se
 * marca por su vehicle_id o su number. B2710 y B2711 se ven como cualquier otro sin sugerencias.
 */
const base = (vehicle_id: string, number: string) => ({
  fuente: 'motive',
  vehicle_id,
  number,
  vin: null,
  primera_muestra_en: '2026-12-01T08:00:00Z',
  ultima_muestra_en: '2026-12-08T08:00:00Z',
  sugerencias: [] as { vehiculo_id: string; economico: string }[],
});

// Los ids de React (`_r_9_`) cambian entre renders y no son parte del contenido.
const normalizar = (html: string, numero: string) =>
  html
    .split(numero)
    .join('#')
    .replace(/_r_[a-z0-9]+_/g, 'ID');

describe('Propiedad 9 — reservas sin trato especial', () => {
  it('la fila de una reserva es idéntica a la de otro vehículo, salvo su nombre', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('B2710', 'B2711'),
        fc.stringMatching(/^B[0-9]{4}$/),
        (reserva, otro) => {
          fc.pre(otro !== reserva);
          const a = renderizar(
            <FilaSugerencias
              fila={base('MTV-1', reserva)}
              vehiculos={[]}
              enlacesVigentes={[]}
              enviando={false}
              onConfirmar={() => undefined}
            />,
          );
          const htmlA = normalizar(a.container.innerHTML, reserva);
          cleanup();
          const b = renderizar(
            <FilaSugerencias
              fila={base('MTV-1', otro)}
              vehiculos={[]}
              enlacesVigentes={[]}
              enviando={false}
              onConfirmar={() => undefined}
            />,
          );
          const htmlB = normalizar(b.container.innerHTML, otro);
          cleanup();
          expect(htmlA).toBe(htmlB);
        },
      ),
      { numRuns: 20 },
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
