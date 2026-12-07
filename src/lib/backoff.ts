/*
 * Espera creciente entre reintentos: se duplica en cada intento hasta un tope.
 * Sin jitter: el panel tiene una sola sesión por pestaña, no hay ráfaga que dispersar.
 */

/**
 * Espera (ms) antes del reintento `attempt` (base 1): `baseMs`, `2·baseMs`, `4·baseMs`…
 * sin pasar de `maxMs`. Un intento menor que 1 se trata como el primero.
 */
export function backoffDelay(attempt: number, baseMs: number, maxMs: number): number {
  const exponent = Math.max(0, Math.floor(attempt) - 1);
  return Math.min(baseMs * 2 ** exponent, maxMs);
}
