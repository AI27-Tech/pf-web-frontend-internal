/*
 * Wrapper de dominio para la ficha técnica y el catálogo GPS (E8-T12).
 *
 * Las features hablan con este wrapper y no con client.ts. Las dos operaciones
 * de ficha y el catálogo existen en el contrato tracer.21.
 */

import type {
  DispositivoGps,
  FichaTecnica,
  FichaTecnicaEntrada,
  PaginaGps,
} from '../contracts/fichaTecnica';
import { request } from './client';

/** Lee la ficha técnica confirmada por el BFF. */
export async function obtenerFicha(id: string, accessToken: string): Promise<FichaTecnica> {
  return request<FichaTecnica>(`/viajes/${id}/ficha`, { accessToken });
}

/** Guarda parcialmente la ficha; las colecciones se reemplazan en el BFF. */
export async function guardarFicha(
  id: string,
  entrada: FichaTecnicaEntrada,
  accessToken: string,
): Promise<FichaTecnica> {
  return request<FichaTecnica>(`/viajes/${id}/ficha`, {
    method: 'PATCH',
    body: entrada,
    accessToken,
  });
}

/**
 * Obtiene el catálogo registrado de GPS, siguiendo `cursor_siguiente` hasta la última
 * página (bff.yaml, listarGps). El BFF devuelve solo activos; el filtro es defensa.
 */
export async function listarGps(accessToken: string): Promise<DispositivoGps[]> {
  const dispositivos: DispositivoGps[] = [];
  let cursor: string | undefined;
  for (;;) {
    const query = cursor === undefined ? '' : `?cursor=${encodeURIComponent(cursor)}`;
    const pagina = await request<PaginaGps>(`/gps${query}`, { accessToken });
    dispositivos.push(...pagina.items);
    const siguiente = pagina.cursor_siguiente ?? undefined;
    // Un cursor que no avanza significaría un bucle: se corta en vez de pedirlo otra vez.
    if (siguiente === undefined || siguiente === cursor) break;
    cursor = siguiente;
  }
  return dispositivos.filter((dispositivo) => dispositivo.activo);
}
