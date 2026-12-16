/*
 * Helpers de presentación del histórico del viaje: formato de duración, sufijo de
 * cantidad, variante del badge de autorización e id de la nota de incidencia en atención.
 */
import type { EjeAutorizacionEstadia } from '@/lib/contracts/historicoViaje';

/** Id de la nota que explica por qué "Marcar incidencia" está deshabilitado. */
export const ID_NOTA_INCIDENCIA_EN_ATENCION = 'nota-incidencia-en-atencion';

/** Variante del badge de autorización: lo que requiere atención se ve de inmediato. */
export const VARIANTE_EJE: Record<EjeAutorizacionEstadia, 'secure' | 'alert' | 'warning'> = {
  autorizada: 'secure',
  no_autorizada: 'alert',
  antes_200km: 'warning',
};

/** Formatea una duración en ms a "Xh Ym"; null si no es derivable. */
export function formatearDuracion(ms: number | null): string {
  if (ms === null) return '—';
  const totalMin = Math.floor(ms / 60_000);
  const horas = Math.floor(totalMin / 60);
  const minutos = totalMin % 60;
  return horas > 0 ? `${horas}h ${minutos}m` : `${minutos}m`;
}

/** Cantidad entre paréntesis en el título de la sección; vacía mientras la lista carga. */
export function sufijoCantidad(cantidad: number | undefined): string {
  return cantidad === undefined ? '' : ` (${cantidad})`;
}
