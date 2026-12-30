/*
 * Avisos de la posición de la escolta en el dashboard, calculados sobre TODOS los viajes del mapa.
 *
 * Un 403 no avisa: ese viaje queda sin marcas. Un error degradado (503) y un fallo duro se
 * avisan por separado, así que con errores mixtos ninguno oculta al otro (revisión del PR #60).
 * Los textos son los de la sección de posiciones del detalle del viaje (DEC-175 #3).
 */
import { ApiError, esProhibido } from '@/lib/api/errors';
import type { PosicionesDeViaje } from '@/features/viajes/posiciones/usePosicionesViajes';

export const AVISO_ULTIMA_CONOCIDA =
  'No se pudo actualizar la posición de la escolta. Se muestra la última posición conocida de cada unidad.';
export const AVISO_DEGRADADO_SIN_DATOS =
  'No se pudo consultar la posición de la escolta por ahora. Se mostrará en cuanto el servicio responda.';
export const AVISO_FALLO = 'No se pudo cargar la posición de la escolta.';

const esDegradado = (error: Error) => error instanceof ApiError && error.kind === 'degradado';

export function avisosPosiciones(viajes: readonly PosicionesDeViaje[]): string[] {
  const conError = viajes.filter((v) => v.error && !esProhibido(v.error));
  const degradados = conError.filter((v) => v.error && esDegradado(v.error));
  const avisos: string[] = [];
  if (degradados.length > 0) {
    // Basta un viaje degradado sin lectura previa para avisar que faltan posiciones.
    if (degradados.some((v) => v.ultimaConocida)) avisos.push(AVISO_ULTIMA_CONOCIDA);
    if (degradados.some((v) => !v.ultimaConocida)) avisos.push(AVISO_DEGRADADO_SIN_DATOS);
  }
  if (degradados.length < conError.length) avisos.push(AVISO_FALLO);
  return avisos;
}
