/*
 * Textos de una posición de la escolta (DEC-159, corte C).
 *
 * Fechas y antigüedad: `@/lib/fechas` (DEC-156 #6-#7).
 * Sin etiqueta `Stale` en este corte (DEC-159 #16.9): solo hora y antigüedad.
 */

/**
 * Etiqueta de las posiciones que se conservan cuando la lectura responde degradado (5xx).
 * Decisión del Lead en la revisión del PR #42 (2026-12-14).
 */
export const ETIQUETA_ULTIMA_CONOCIDA = 'Última posición conocida';

/** Motive manda `-1` cuando no conoce el rumbo; `0` es norte. */
export function textoRumbo(rumbo: number | null | undefined): string {
  if (rumbo === null || rumbo === undefined || rumbo < 0) return 'sin rumbo';
  return `${rumbo}°`;
}

/**
 * `0` es una unidad detenida, no ausencia. Se muestra sin unidad por decisión del Lead:
 * el contrato entrega la velocidad "tal como la entrega el proveedor" y no declara unidad.
 */
export function textoVelocidad(velocidad: number | null | undefined): string {
  if (velocidad === null || velocidad === undefined) return 'sin dato';
  return String(velocidad);
}
