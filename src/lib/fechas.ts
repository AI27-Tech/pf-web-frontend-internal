/*
 * fechas — único módulo del panel interno para mostrar y capturar fechas y horas.
 *
 * DEC-156 #6: el panel muestra y captura en `America/Mexico_City`, sin importar la zona del
 * navegador (la misma zona de DEC-148 #15 y #50).
 * DEC-156 #7: formato `30 nov 2026, 14:05`, reloj de 24 horas. El tiempo relativo ("hace 5 min")
 * solo en listas y bandejas.
 *
 * Al backend siempre se envía el instante en UTC (RFC 3339). Los controles de `@ai27-tech/ui`
 * (`DateInput`, `DateTimeInput`, `TimePicker`) trabajan con hora de pared sin zona; la
 * conversión pared ↔ UTC se hace aquí, con la zona del panel y nunca con la del navegador.
 *
 * Valores aceptados por los formateadores:
 * - Instante con zona (`2026-11-30T20:05:00Z`, `…-06:00`) o `Date`: se convierte a la zona del panel.
 * - Hora de pared sin zona (`2026-11-30T14:05`): ya es hora del panel; se muestra tal cual.
 * - Fecha de calendario (`2026-11-30`): es un día, no un instante; no pasa por zona horaria.
 * Vacío o inválido → `—` al mostrar y `''` al capturar.
 *
 * El nombre del mes sale de una tabla fija (sin punto) y no de `Intl`, porque el texto abreviado
 * de `Intl` cambia entre motores (`nov` / `nov.`, `sept` / `sep`).
 */

/** Zona horaria de todo el panel interno (DEC-156 #6). */
export const ZONA_PANEL = 'America/Mexico_City';

/** Texto para un valor vacío o inválido al mostrar. */
export const SIN_FECHA = '—';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const MINUTO_MS = 60_000;
const HORA_MS = 60 * MINUTO_MS;
const DIA_MS = 24 * HORA_MS;

const PATRON_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/;
const PATRON_PARED = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/;

/** Componentes de calendario y reloj de un instante en la zona del panel. */
interface Partes {
  readonly anio: number;
  readonly mes: number;
  readonly dia: number;
  readonly hora: number;
  readonly minuto: number;
  readonly segundo: number;
}

const FORMATO_PARTES = new Intl.DateTimeFormat('en-US', {
  timeZone: ZONA_PANEL,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
  hourCycle: 'h23',
});

const dos = (n: number) => String(n).padStart(2, '0');
const cuatro = (n: number) => String(n).padStart(4, '0');

/** Componentes del instante en la zona del panel. */
function partesEnPanel(instante: Date): Partes {
  const valores: Record<string, number> = {};
  for (const parte of FORMATO_PARTES.formatToParts(instante)) {
    if (parte.type !== 'literal') valores[parte.type] = Number(parte.value);
  }
  return {
    anio: valores.year ?? 0,
    mes: valores.month ?? 1,
    dia: valores.day ?? 1,
    // Algunos motores entregan "24" a la medianoche aun con `h23`.
    hora: (valores.hour ?? 0) % 24,
    minuto: valores.minute ?? 0,
    segundo: valores.second ?? 0,
  };
}

/** Milisegundos UTC de unos componentes, sin reinterpretar años < 100 como 19xx. */
function utcDe(p: Partes): number {
  const fecha = new Date(0);
  fecha.setUTCFullYear(p.anio, p.mes - 1, p.dia);
  fecha.setUTCHours(p.hora, p.minuto, p.segundo, 0);
  return fecha.getTime();
}

/** Desfase de la zona del panel respecto de UTC en ese instante (ms; CDMX hoy es −6 h). */
function desfaseEn(instanteMs: number): number {
  const instante = new Date(instanteMs);
  const sinMilis = instanteMs - instante.getUTCMilliseconds();
  return utcDe(partesEnPanel(instante)) - sinMilis;
}

/** Componentes de calendario reales (rechaza el 31 de febrero o las 25:00). */
function esReal(p: Partes): boolean {
  if (p.mes < 1 || p.mes > 12 || p.dia < 1 || p.hora > 23 || p.minuto > 59 || p.segundo > 59) {
    return false;
  }
  const fecha = new Date(utcDe(p));
  return (
    fecha.getUTCFullYear() === p.anio &&
    fecha.getUTCMonth() === p.mes - 1 &&
    fecha.getUTCDate() === p.dia
  );
}

/**
 * Instante (ms UTC) de una hora de pared en la zona del panel, o `null` si esa hora no existe
 * en la zona (salto de horario de verano). Se calcula el desfase en el instante tentativo y se
 * corrige una vez, lo que basta aunque la zona tuviera cambio de horario.
 */
function instanteDePared(p: Partes): number | null {
  const comoUtc = utcDe(p);
  let instante = comoUtc - desfaseEn(comoUtc);
  const corregido = comoUtc - desfaseEn(instante);
  if (corregido !== instante) instante = corregido;
  const vuelta = partesEnPanel(new Date(instante));
  const coincide =
    vuelta.anio === p.anio &&
    vuelta.mes === p.mes &&
    vuelta.dia === p.dia &&
    vuelta.hora === p.hora &&
    vuelta.minuto === p.minuto;
  return coincide ? instante : null;
}

function partesDePared(valor: string): Partes | null {
  const m = PATRON_PARED.exec(valor);
  if (m === null) return null;
  const partes: Partes = {
    anio: Number(m[1]),
    mes: Number(m[2]),
    dia: Number(m[3]),
    hora: Number(m[4]),
    minuto: Number(m[5]),
    segundo: m[6] ? Number(m[6]) : 0,
  };
  return esReal(partes) ? partes : null;
}

function partesDeFecha(valor: string): Partes | null {
  const m = PATRON_FECHA.exec(valor);
  if (m === null) return null;
  const partes: Partes = {
    anio: Number(m[1]),
    mes: Number(m[2]),
    dia: Number(m[3]),
    hora: 0,
    minuto: 0,
    segundo: 0,
  };
  return esReal(partes) ? partes : null;
}

type Valor = string | Date | null | undefined;

/** Instante de un valor con zona, de una hora de pared del panel o de un `Date`; `null` si no hay. */
function aInstante(valor: Valor): Date | null {
  if (valor === null || valor === undefined || valor === '') return null;
  if (valor instanceof Date) return Number.isNaN(valor.getTime()) ? null : valor;
  if (PATRON_FECHA.test(valor)) {
    const partes = partesDeFecha(valor);
    const ms = partes ? instanteDePared(partes) : null;
    return ms === null ? null : new Date(ms);
  }
  if (PATRON_PARED.test(valor)) {
    const partes = partesDePared(valor);
    const ms = partes ? instanteDePared(partes) : null;
    return ms === null ? null : new Date(ms);
  }
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
}

/** Componentes en la zona del panel. Una fecha de calendario no pasa por zona horaria. */
function partesDe(valor: Valor): Partes | null {
  if (typeof valor === 'string' && PATRON_FECHA.test(valor)) return partesDeFecha(valor);
  const instante = aInstante(valor);
  return instante ? partesEnPanel(instante) : null;
}

const nombreMes = (p: Partes) => MESES[p.mes - 1] ?? '';
const textoFecha = (p: Partes) => `${p.dia} ${nombreMes(p)} ${p.anio}`;
const textoHora = (p: Partes) => `${dos(p.hora)}:${dos(p.minuto)}`;

/** "30 nov 2026, 14:05" en la zona del panel (DEC-156 #6 y #7). `—` si no hay valor. */
export function formatearFechaHora(valor: Valor): string {
  const p = partesDe(valor);
  return p ? `${textoFecha(p)}, ${textoHora(p)}` : SIN_FECHA;
}

/** "30 nov 2026": día en la zona del panel, o la fecha de calendario tal cual. `—` si no hay valor. */
export function formatearFecha(valor: Valor): string {
  const p = partesDe(valor);
  return p ? textoFecha(p) : SIN_FECHA;
}

/** "14:05", 24 horas, en la zona del panel. `—` si no hay valor. */
export function formatearHora(valor: Valor): string {
  const p = partesDe(valor);
  return p ? textoHora(p) : SIN_FECHA;
}

/**
 * Formato corto para filas de listas y bandejas: la hora si el valor es del mismo día que
 * `ahora` en la zona del panel; si no, "30 nov". `—` si no hay valor.
 */
export function formatearCorto(valor: Valor, ahora: Date = new Date()): string {
  const p = partesDe(valor);
  if (!p) return SIN_FECHA;
  return aFechaPanel(ahora) === `${cuatro(p.anio)}-${dos(p.mes)}-${dos(p.dia)}`
    ? textoHora(p)
    : `${p.dia} ${nombreMes(p)}`;
}

/**
 * Tiempo relativo, solo para listas y bandejas (DEC-156 #7): "hace un momento", "hace 5 min",
 * "hace 3 h". A partir de 24 h, o si el valor es posterior a `ahora`, se muestra la fecha y hora
 * absoluta. `—` si no hay valor.
 */
export function formatearRelativo(valor: Valor, ahora: Date = new Date()): string {
  const instante = aInstante(valor);
  if (!instante) return SIN_FECHA;
  const transcurrido = ahora.getTime() - instante.getTime();
  if (transcurrido < 0 || transcurrido >= DIA_MS) return formatearFechaHora(instante);
  if (transcurrido < MINUTO_MS) return 'hace un momento';
  if (transcurrido < HORA_MS) return `hace ${Math.floor(transcurrido / MINUTO_MS)} min`;
  return `hace ${Math.floor(transcurrido / HORA_MS)} h`;
}

/** Instante → hora de pared del panel `YYYY-MM-DDTHH:mm` (valor de `DateTimeInput`). `''` si no hay. */
export function aHoraDeParedPanel(valor: Valor): string {
  const instante = aInstante(valor);
  if (!instante) return '';
  const p = partesEnPanel(instante);
  return `${cuatro(p.anio)}-${dos(p.mes)}-${dos(p.dia)}T${textoHora(p)}`;
}

/** Instante → día de calendario del panel `YYYY-MM-DD` (valor de `DateInput`). `''` si no hay. */
export function aFechaPanel(valor: Valor): string {
  if (typeof valor === 'string' && PATRON_FECHA.test(valor)) {
    return partesDeFecha(valor) ? valor : '';
  }
  return aHoraDeParedPanel(valor).slice(0, 10);
}

/**
 * Hora de pared del panel `YYYY-MM-DDTHH:mm` (o con segundos) → instante ISO en UTC para el
 * contrato. `''` si está vacía, no tiene ese formato, no es una fecha real o no existe en la zona.
 */
export function desdeHoraDeParedPanel(pared: string): string {
  const partes = partesDePared(pared);
  if (!partes) return '';
  const ms = instanteDePared(partes);
  return ms === null ? '' : new Date(ms).toISOString();
}

/** 00:00 en la zona del panel del día de `ahora`. */
export function inicioDiaPanel(ahora: Date): Date {
  const p = partesEnPanel(ahora);
  return inicioDeDia(p.anio, p.mes, p.dia);
}

/** 00:00 del lunes de la semana de `ahora`, en la zona del panel. */
export function inicioSemanaPanel(ahora: Date): Date {
  const p = partesEnPanel(ahora);
  // Aritmética de calendario en UTC puro sobre el día del panel (0 = domingo).
  const lunes = new Date(utcDe({ ...p, hora: 0, minuto: 0, segundo: 0 }));
  lunes.setUTCDate(lunes.getUTCDate() - ((lunes.getUTCDay() + 6) % 7));
  return inicioDeDia(lunes.getUTCFullYear(), lunes.getUTCMonth() + 1, lunes.getUTCDate());
}

/** 00:00 del día 1 del mes de `ahora`, en la zona del panel. */
export function inicioMesPanel(ahora: Date): Date {
  const p = partesEnPanel(ahora);
  return inicioDeDia(p.anio, p.mes, 1);
}

function inicioDeDia(anio: number, mes: number, dia: number): Date {
  const partes: Partes = { anio, mes, dia, hora: 0, minuto: 0, segundo: 0 };
  // Si la medianoche no existiera (salto de horario), se usa el desfase previo al salto.
  const comoUtc = utcDe(partes);
  return new Date(instanteDePared(partes) ?? comoUtc - desfaseEn(comoUtc));
}
