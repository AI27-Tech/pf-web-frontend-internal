/*
 * Textos de una posición de la escolta (DEC-159, corte C).
 *
 * Fechas y antigüedad: `@/lib/fechas` (DEC-156 #6-#7).
 * Sin etiqueta `Stale` en este corte (DEC-159 #16.9): solo hora y antigüedad.
 */
import type { MovimientoEscolta } from '@/lib/contracts/posiciones';
import { formatearHora } from '@/lib/fechas';

/**
 * Etiqueta de las posiciones que se conservan con `503` o el error degradado del cliente.
 * Decisión del Lead en la revisión del PR #42 (2026-12-14).
 */
export const ETIQUETA_ULTIMA_CONOCIDA = 'Última posición conocida';

/** Motive manda `-1` cuando no conoce el rumbo; `0` es norte. */
export function textoRumbo(rumbo: number | null | undefined): string {
  if (rumbo === null || rumbo === undefined || rumbo < 0) return 'sin rumbo';
  return `${rumbo}°`;
}

/**
 * Estado de la unidad junto a su hora (DEC-165, tarjeta del corte C). HH:MM es la hora de
 * `located_at` en la zona del panel. Son los textos que DEC-171 #2 fijó para el cliente;
 * para el panel siguen como propuesta, por confirmar con el Lead. `null` si no viene
 * `movimiento`: no se muestra estado.
 */
export function textoMovimiento(
  movimiento: MovimientoEscolta | null | undefined,
  locatedAt: string,
): string | null {
  switch (movimiento) {
    case 'en_marcha':
      return 'En marcha';
    case 'detenido':
      return 'Detenido';
    case 'estacionado':
      return `Estacionado desde ${formatearHora(locatedAt)}`;
    case 'sin_senal':
      return `Sin señal desde ${formatearHora(locatedAt)}`;
    default:
      return null;
  }
}

/**
 * `0` es una unidad detenida, no ausencia. Se muestra sin unidad por decisión del Lead:
 * el contrato entrega la velocidad "tal como la entrega el proveedor" y no declara unidad.
 */
export function textoVelocidad(velocidad: number | null | undefined): string {
  if (velocidad === null || velocidad === undefined) return 'sin dato';
  return String(velocidad);
}
