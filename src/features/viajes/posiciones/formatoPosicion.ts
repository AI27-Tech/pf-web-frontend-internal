/*
 * Textos de una posición de la escolta (DEC-159, corte C).
 *
 * Fechas y antigüedad: `@/lib/fechas` (DEC-156 #6-#7).
 * Sin etiqueta `Stale` en este corte (DEC-159 #16.9): solo hora y antigüedad.
 */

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
