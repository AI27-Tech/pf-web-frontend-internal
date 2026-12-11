/*
 * Textos del enlace de vehículos de Motive (E2-T12, DEC-163). Los errores se clasifican por
 * `status`, nunca por el `mensaje` ni por un `codigo` del `bff` (R8.4): los `409` de crear y
 * cambiar no enumeran códigos, así que todos usan el mismo texto genérico (R8.3).
 */
import { ApiError } from '@/lib/api/errors';
import type { VehiculoMotiveSinEnlazar } from '@/lib/contracts/enlacesMotive';

/** Traducción de `EnlaceMotive.causa_cierre`; cualquier otro valor usa el texto genérico (R3.4). */
const CAUSA_CIERRE: Readonly<Record<string, string>> = {
  cambio: 'Cambiado por otro vehículo de Motive',
  quitado: 'Enlace quitado',
  baja_vehiculo: 'El vehículo se dio de baja',
};

export const CAUSA_CIERRE_DESCONOCIDA = 'Enlace cerrado';

export function textoCausaCierre(causa: string | null | undefined): string {
  if (causa == null) return CAUSA_CIERRE_DESCONOCIDA;
  return CAUSA_CIERRE[causa] ?? CAUSA_CIERRE_DESCONOCIDA;
}

export type ClaseErrorEnlace =
  'invalido' | 'prohibido' | 'noEncontrado' | 'conflicto' | 'servicio' | 'red' | 'desconocido';

/** Clasifica el error por `status`; sin `status`, solo distingue la falta de red. */
export function clasificarErrorEnlace(error: unknown): ClaseErrorEnlace {
  if (!(error instanceof ApiError)) return 'desconocido';
  switch (error.status) {
    case 400:
      return 'invalido';
    case 403:
      return 'prohibido';
    case 404:
      return 'noEncontrado';
    case 409:
      return 'conflicto';
    default:
      break;
  }
  if (error.status !== undefined && error.status >= 500) return 'servicio';
  if (error.kind === 'red') return 'red';
  if (error.kind === 'degradado') return 'servicio';
  return 'desconocido';
}

export const MENSAJE_CONFLICTO =
  'El enlace cambió en otra operación o el vehículo de Motive ya está enlazado. Recarga e intenta de nuevo.';

const MENSAJES_ERROR: Readonly<Record<ClaseErrorEnlace, string>> = {
  invalido: 'El identificador de Motive no es válido.',
  prohibido: 'No tienes permiso para enlazar vehículos de Motive.',
  noEncontrado: 'El vehículo ya no existe. Recarga la lista de vehículos.',
  conflicto: MENSAJE_CONFLICTO,
  servicio: 'El servicio no está disponible. Reintenta más tarde.',
  red: 'No se pudo conectar con el servicio. Revisa la conexión.',
  desconocido: 'No se pudo completar la operación. Reintenta.',
};

export function mensajeErrorEnlace(error: unknown): string {
  return MENSAJES_ERROR[clasificarErrorEnlace(error)];
}

/** Texto del aviso del diálogo cuando el `404` de cambiar o quitar indica que ya no hay enlace vigente (R5.5, R6.5). */
export const MENSAJE_SIN_ENLACE_VIGENTE =
  'El vehículo ya no tiene un enlace vigente. Se actualizó su estado.';

export const CONFIRMACION_CAMBIAR =
  'Las posiciones ya guardadas conservan el vehículo anterior y las nuevas seguirán el enlace nuevo.';

export const CONFIRMACION_QUITAR =
  'El vehículo volverá a «pendiente de enlazar». Sus posiciones nuevas quedarán sin atribuir y las ya guardadas conservan su vehículo.';

export const NOTA_REFRESCO_MAPA =
  'El mapa puede tardar hasta unos 30 segundos en reflejar el cambio.';

export const SIN_NUMERO = 'Sin número';

/** "B2474 · MTV-1001 · VIN" para el selector; si no hay `number`, usa "Sin número". */
export function etiquetaVehiculoMotive(
  v: Pick<VehiculoMotiveSinEnlazar, 'number' | 'vehicle_id' | 'vin'>,
): string {
  const partes = [v.number?.trim() || SIN_NUMERO, v.vehicle_id];
  if (v.vin) partes.push(v.vin);
  return partes.join(' · ');
}
