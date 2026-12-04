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
 * `0` es una unidad detenida, no ausencia. Motive entrega `kph`; la unidad solo se pinta
 * cuando la fuente es `motive`, y otra fuente se muestra sin unidad.
 */
export function textoVelocidad(velocidad: number | null | undefined, fuente?: string): string {
  if (velocidad === null || velocidad === undefined) return 'sin dato';
  return fuente === 'motive' ? `${velocidad} km/h` : String(velocidad);
}
