/*
 * Wrapper de dominio para la posición de la escolta (corte C de DEC-159, tracer.51).
 *
 * La lista llega vacía si el viaje no está en curso o no hay posición: no es un error.
 */

import type { PosicionesViaje } from '../contracts/posiciones';
import { request } from './client';

/** Lee la última posición de cada unidad de la escolta del viaje. */
export function listarPosicionesViaje(id: string, accessToken: string): Promise<PosicionesViaje> {
  return request<PosicionesViaje>(`/viajes/${id}/posiciones`, { accessToken });
}
