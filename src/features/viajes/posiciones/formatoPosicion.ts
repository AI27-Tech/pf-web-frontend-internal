/*
 * Textos de una posición de la escolta (DEC-159, corte C).
 *
 * Hora en `America/Mexico_City`, 24 h, con la forma "30 nov 2026, 14:05" (DEC-156 #6-#7).
 * Sin etiqueta `Stale` en este corte (DEC-159 #16.9): solo hora y antigüedad.
 */

const FORMATO_HORA = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Mexico_City',
  hourCycle: 'h23',
});

const RELATIVO = new Intl.RelativeTimeFormat('es-MX', { style: 'short', numeric: 'auto' });

/** "30 nov 2026, 14:05"; el valor crudo si no es una fecha. */
export function formatearHoraPosicion(iso: string): string {
  const fecha = new Date(iso);
  return Number.isNaN(fecha.getTime()) ? iso : FORMATO_HORA.format(fecha);
}

/** "hace 45 s", "hace 3 min", "hace 2 h", "hace 1 d"; vacío si no es una fecha. */
export function antiguedadPosicion(iso: string, ahora: Date = new Date()): string {
  const instante = new Date(iso).getTime();
  if (Number.isNaN(instante)) return '';
  // Un reloj del navegador atrasado no debe producir "dentro de".
  const segundos = Math.max(0, Math.round((ahora.getTime() - instante) / 1000));
  if (segundos < 60) return RELATIVO.format(-segundos, 'second');
  const minutos = Math.floor(segundos / 60);
  if (minutos < 60) return RELATIVO.format(-minutos, 'minute');
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return RELATIVO.format(-horas, 'hour');
  return RELATIVO.format(-Math.floor(horas / 24), 'day');
}

/** Motive manda `-1` cuando no conoce el rumbo; `0` es norte. */
export function textoRumbo(rumbo: number | null | undefined): string {
  if (rumbo === null || rumbo === undefined || rumbo < 0) return 'sin rumbo';
  return `${rumbo}°`;
}

/**
 * `0` es una unidad detenida, no ausencia. Motive entrega `kph`; la unidad solo se pinta
 * cuando la fuente es `motive`, y otra fuente se muestra sin unidad.
 */
export function textoVelocidad(velocidad: number | null | undefined, fuente?: string): string {
  if (velocidad === null || velocidad === undefined) return 'sin dato';
  return fuente === 'motive' ? `${velocidad} km/h` : String(velocidad);
}
