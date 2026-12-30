/*
 * Propiedad 5 (E2-T12, R7.2): la lista mostrada es una permutación de la recibida, está en orden
 * ascendente por `number` y los elementos sin `number` quedan al final en su orden de llegada.
 */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { ordenSinEnlazar } from '@/features/catalogos/enlaceMotive/ordenSinEnlazar';

const comparador = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

const numero = fc.option(
  fc.oneof(fc.stringMatching(/^[A-Z][0-9]{1,4}$/), fc.constant('  '), fc.constant('')),
  {
    nil: undefined,
  },
);
const fila = fc.record({ number: fc.oneof(numero, fc.constant(null)) });
const filas = fc
  .array(fila, { maxLength: 30 })
  .map((lista) => lista.map((f, posicion) => ({ ...f, posicion })));

const vacio = (n: string | null | undefined) => !n || n.trim() === '';

describe('Propiedad 5 — orden por number', () => {
  it('es una permutación, ordenada, con los vacíos al final en orden de llegada', () => {
    fc.assert(
      fc.property(filas, (entrada) => {
        const salida = ordenSinEnlazar(entrada);
        expect(salida).toHaveLength(entrada.length);
        expect([...salida].sort((a, b) => a.posicion - b.posicion)).toEqual(entrada);

        const conNumero = salida.filter((f) => !vacio(f.number));
        const sinNumero = salida.filter((f) => vacio(f.number));
        expect(salida.slice(0, conNumero.length)).toEqual(conNumero);
        expect(sinNumero.map((f) => f.posicion)).toEqual(
          entrada.filter((f) => vacio(f.number)).map((f) => f.posicion),
        );
        for (let i = 1; i < conNumero.length; i += 1) {
          const previo = conNumero[i - 1]!.number!.trim();
          const actual = conNumero[i]!.number!.trim();
          expect(comparador.compare(previo, actual)).toBeLessThanOrEqual(0);
        }
      }),
      { numRuns: 200 },
    );
  });
});
