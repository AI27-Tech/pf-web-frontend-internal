/**
 * Destino `redirect` del login: solo se acepta una ruta interna.
 */
import { describe, expect, it } from 'vitest';
import { DESTINO_POR_DEFECTO, destinoRedirectSeguro } from '@/lib/redireccion';

describe('destinoRedirectSeguro', () => {
  it.each(['/', '/viajes', '/viajes/VJ-1001/ficha', '/monitoreo/dashboard?estado=EN_RUTA#fila'])(
    'acepta la ruta interna %s',
    (ruta) => {
      expect(destinoRedirectSeguro(ruta)).toBe(ruta);
    },
  );

  it.each([
    ['dos barras (otro origen)', '//sitio-externo.com'],
    ['dos barras con ruta', '//sitio-externo.com/viajes'],
    ['barra y barra invertida', '/\\sitio-externo.com'],
    ['barra invertida más adelante', '/viajes\\..\\otro'],
    ['tabulador entre las barras', '/\t/sitio-externo.com'],
    ['salto de línea entre las barras', '/\n/sitio-externo.com'],
    ['URL absoluta', 'https://sitio-externo.com'],
    ['esquema javascript', 'javascript:alert(1)'],
    ['ruta relativa', 'viajes'],
    ['cadena vacía', ''],
  ])('rechaza %s', (_caso, valor) => {
    expect(destinoRedirectSeguro(valor)).toBeUndefined();
  });

  it.each([undefined, null, 42, {}, ['/viajes']])('rechaza un valor que no es texto (%s)', (v) => {
    expect(destinoRedirectSeguro(v)).toBeUndefined();
  });

  it('el destino por defecto es la raíz', () => {
    expect(DESTINO_POR_DEFECTO).toBe('/');
  });
});
