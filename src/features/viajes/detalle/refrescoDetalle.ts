/*
 * Cadencia de refresco del detalle del viaje (E2-T14).
 *
 * `SIN_SENAL` solo se abre con el viaje en curso. En esos estados el detalle se
 * vuelve a leer para que la condición aparezca y desaparezca sin recargar; en
 * cualquier otro estado no se consulta de más.
 */

import { EstadoViaje } from '@/lib/contracts/viajeDetalle';

/** Intervalo de refresco del detalle mientras el viaje está en curso. */
export const INTERVALO_REFRESCO_DETALLE_MS = 15_000;

/** Estados en curso en los que `operacion` puede abrir `SIN_SENAL` (DEC-159, DEC-166). */
const ESTADOS_EN_CURSO: ReadonlySet<string> = new Set([
  EstadoViaje.EnEmbarque,
  EstadoViaje.EnTransito,
  EstadoViaje.EnDestino,
  EstadoViaje.EnDescarga,
]);

/**
 * Intervalo de refresco para un estado del viaje, o `false` si no corresponde.
 * Sin estado (carga inicial o error) tampoco hay intervalo.
 */
export function intervaloRefrescoDetalle(estado: string | undefined): number | false {
  if (estado === undefined || !ESTADOS_EN_CURSO.has(estado)) return false;
  return INTERVALO_REFRESCO_DETALLE_MS;
}
