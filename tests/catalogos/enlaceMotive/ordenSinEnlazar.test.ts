import { describe, expect, it } from 'vitest';
import { ordenSinEnlazar } from '@/features/catalogos/enlaceMotive/ordenSinEnlazar';

const fila = (id: string, number?: string | null) => ({ id, number });
const ids = (filas: { id: string }[]) => filas.map((f) => f.id);

describe('ordenSinEnlazar', () => {
  it('ordena ascendente por number con comparación natural (B2 antes que B10)', () => {
    const salida = ordenSinEnlazar([fila('a', 'B10'), fila('b', 'B2'), fila('c', 'B3')]);
    expect(ids(salida)).toEqual(['b', 'c', 'a']);
  });

  it('deja al final los elementos con number null, ausente o vacío, en su orden de llegada', () => {
    const salida = ordenSinEnlazar([
      fila('v1', null),
      fila('a', 'B9'),
      fila('v2', ''),
      fila('b', 'B1'),
      fila('v3'),
      fila('v4', '   '),
    ]);
    expect(ids(salida)).toEqual(['b', 'a', 'v1', 'v2', 'v3', 'v4']);
  });

  it('conserva el orden de llegada en los empates', () => {
    const salida = ordenSinEnlazar([fila('x', 'B5'), fila('y', 'b5'), fila('z', 'B5')]);
    expect(ids(salida)).toEqual(['x', 'y', 'z']);
  });

  it('no muta la entrada y acepta una lista vacía', () => {
    const entrada = [fila('a', 'B2'), fila('b', 'B1')];
    ordenSinEnlazar(entrada);
    expect(ids(entrada)).toEqual(['a', 'b']);
    expect(ordenSinEnlazar([])).toEqual([]);
  });
});
