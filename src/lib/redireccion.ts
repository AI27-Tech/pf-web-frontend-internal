/**
 * Validación del destino `redirect` que recibe el login por la URL.
 *
 * El parámetro llega del exterior: un enlace manipulado puede traer `//sitio-externo` o
 * `/\sitio-externo`, que el navegador interpreta como otro origen. Solo se acepta una ruta
 * interna: empieza con `/` y no con `//` ni `/\`.
 *
 * También se rechazan los caracteres de control (tabulador, salto de línea) y la barra
 * invertida en cualquier posición: el navegador los elimina o los normaliza al resolver la URL,
 * así que `/\t/sitio-externo` termina siendo `//sitio-externo`.
 */
export const DESTINO_POR_DEFECTO = '/';

// eslint-disable-next-line no-control-regex -- los caracteres de control son justo lo que se rechaza
const CARACTERES_PROHIBIDOS = /[\u0000-\u001f\u007f\\]/;

/** Devuelve `valor` si es una ruta interna segura; si no, `undefined`. */
export function destinoRedirectSeguro(valor: unknown): string | undefined {
  if (typeof valor !== 'string') return undefined;
  if (!valor.startsWith('/') || valor.startsWith('//')) return undefined;
  if (CARACTERES_PROHIBIDOS.test(valor)) return undefined;
  return valor;
}
