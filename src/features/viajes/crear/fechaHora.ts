/*
 * fechaHora — arma el `fecha_hora_servicio` del contrato a partir de los dos campos del
 * formulario, "Fecha" (`DateInput`, `YYYY-MM-DD`) y "Hora" (`TimePicker`, `HH:mm`).
 *
 * El contrato espera un solo instante en UTC, RFC 3339 (`2026-11-20T15:30:00.000Z`).
 * La fecha y la hora capturadas son hora de pared de `America/Mexico_City`, sin importar la
 * zona del navegador (DEC-156 #6); se combinan en esa zona y se convierten a UTC aquí, una
 * sola vez, con `@/lib/fechas`. Mandar solo fecha o solo hora no es válido para el contrato.
 *
 * Solo clasifica lo capturado; si es obligatorio lo decide el formulario. No se rechazan
 * fechas pasadas: ninguna HU define esa regla. Función pura, sin estado ni efectos.
 */
import { desdeHoraDeParedPanel } from '@/lib/fechas';

export type ResultadoFechaHora =
  /** Ni fecha ni hora. */
  | { readonly estado: 'vacio' }
  /** Fecha y hora completas y reales; `iso` es el instante en UTC listo para el contrato. */
  | { readonly estado: 'valido'; readonly iso: string }
  /** Falta uno de los dos campos; no se puede formar un instante. */
  | { readonly estado: 'incompleto'; readonly falta: 'fecha' | 'hora' }
  /** Ambos tienen texto, pero no forman una fecha real (por ejemplo, 31 de febrero). */
  | { readonly estado: 'invalido' };

const PATRON_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const PATRON_HORA = /^\d{2}:\d{2}$/;

export function resolverFechaHora(fecha: string, hora: string): ResultadoFechaHora {
  const tieneFecha = fecha !== '';
  const tieneHora = hora !== '';
  if (!tieneFecha && !tieneHora) return { estado: 'vacio' };
  if (!tieneFecha) return { estado: 'incompleto', falta: 'fecha' };
  if (!tieneHora) return { estado: 'incompleto', falta: 'hora' };
  if (!PATRON_FECHA.test(fecha) || !PATRON_HORA.test(hora)) return { estado: 'invalido' };
  // Rechaza fechas inexistentes u horas fuera de rango en lugar de corregirlas hacia otro día.
  const iso = desdeHoraDeParedPanel(`${fecha}T${hora}`);
  return iso === '' ? { estado: 'invalido' } : { estado: 'valido', iso };
}
