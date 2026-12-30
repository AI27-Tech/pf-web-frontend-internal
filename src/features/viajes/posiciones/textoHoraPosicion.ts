/* Hora de una posición y su antigüedad, para el flotante del mapa del dashboard. */
import { formatearFechaHora, formatearRelativo } from '@/lib/fechas';

export function textoHoraPosicion(iso: string, ahora: Date = new Date()): string {
  const relativo = formatearRelativo(iso, ahora);
  return relativo.startsWith('hace')
    ? `${formatearFechaHora(iso)} (${relativo})`
    : formatearFechaHora(iso);
}
