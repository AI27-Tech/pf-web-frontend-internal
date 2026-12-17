/*
 * Aviso «Sin conexión con el proveedor» (E2-T15, DEC-170 #12 a #18).
 *
 * `canal` ausente significa «sin información» (viaje sin GPS, no en curso, o el backend
 * no pudo leerlo): no es error ni aviso. `normal` y un estado que el panel no conoce
 * tampoco muestran nada; solo `caido` lo hace.
 */
import type { CanalSenal } from '@/lib/contracts/viajeDetalle';
import { formatearHora } from '@/lib/fechas';

export interface AvisoCanalCaido {
  /** Hora de `desde` en `America/Mexico_City` ("HH:MM"), o null si el backend no la mandó. */
  readonly hora: string | null;
}

/** Devuelve los datos del aviso, o null cuando no corresponde mostrar nada. */
export function avisoCanalCaido(canal: CanalSenal | null | undefined): AvisoCanalCaido | null {
  if (!canal || canal.estado !== 'caido') return null;
  return { hora: canal.desde ? formatearHora(canal.desde) : null };
}

/** Texto del aviso, confirmado por el Lead (DEC-170 #14). */
export function textoCanalCaido(aviso: AvisoCanalCaido): string {
  return aviso.hora
    ? `Sin conexión con el proveedor desde ${aviso.hora}`
    : 'Sin conexión con el proveedor';
}
