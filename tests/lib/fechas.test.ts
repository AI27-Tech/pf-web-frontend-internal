/*
 * Módulo único de fechas del panel (DEC-156 #6 y #7): se muestra y se captura en
 * `America/Mexico_City` sin importar la zona del navegador, con el formato `30 nov 2026, 14:05`.
 * Los casos usan instantes UTC explícitos; la suite corre con `TZ` fijo distinto de CDMX
 * (vite.config.ts), así que una conversión con la zona del navegador fallaría aquí.
 */
import { describe, expect, it } from 'vitest';
import {
  SIN_FECHA,
  ZONA_PANEL,
  aFechaPanel,
  aHoraDeParedPanel,
  desdeHoraDeParedPanel,
  formatearCorto,
  formatearFecha,
  formatearFechaHora,
  formatearHora,
  formatearRelativo,
  inicioDiaPanel,
  inicioMesPanel,
  inicioSemanaPanel,
} from '@/lib/fechas';

describe('zona del panel', () => {
  it('es America/Mexico_City y la máquina de pruebas está en otra zona', () => {
    expect(ZONA_PANEL).toBe('America/Mexico_City');
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).not.toBe(ZONA_PANEL);
  });
});

describe('formatearFechaHora', () => {
  it('muestra "30 nov 2026, 14:05" en la zona del panel, 24 horas y mes sin punto', () => {
    expect(formatearFechaHora('2026-11-30T20:05:00Z')).toBe('30 nov 2026, 14:05');
    expect(formatearFechaHora('2026-11-30T20:05:00.000Z')).toBe('30 nov 2026, 14:05');
    expect(formatearFechaHora(new Date('2026-09-01T03:07:00Z'))).toBe('31 ago 2026, 21:07');
  });

  it('respeta un instante con desfase explícito', () => {
    expect(formatearFechaHora('2026-11-30T14:05:00-06:00')).toBe('30 nov 2026, 14:05');
  });

  it('una hora de pared sin zona ya es hora del panel', () => {
    expect(formatearFechaHora('2026-11-30T14:05')).toBe('30 nov 2026, 14:05');
  });

  it('cruza la medianoche de CDMX: en UTC ya es el día siguiente', () => {
    expect(formatearFechaHora('2026-12-01T05:59:00Z')).toBe('30 nov 2026, 23:59');
    expect(formatearFechaHora('2026-12-01T06:00:00Z')).toBe('1 dic 2026, 00:00');
  });

  it('vacío o inválido → "—"', () => {
    expect(formatearFechaHora(null)).toBe(SIN_FECHA);
    expect(formatearFechaHora(undefined)).toBe(SIN_FECHA);
    expect(formatearFechaHora('')).toBe(SIN_FECHA);
    expect(formatearFechaHora('no es fecha')).toBe(SIN_FECHA);
    expect(formatearFechaHora(new Date(Number.NaN))).toBe(SIN_FECHA);
  });
});

describe('formatearFecha y formatearHora', () => {
  it('separan la fecha y la hora del mismo instante', () => {
    expect(formatearFecha('2026-11-30T20:05:00Z')).toBe('30 nov 2026');
    expect(formatearHora('2026-11-30T20:05:00Z')).toBe('14:05');
    expect(formatearHora('2026-12-01T06:00:00Z')).toBe('00:00');
  });

  it('una fecha de calendario no pasa por zona horaria', () => {
    expect(formatearFecha('2026-11-13')).toBe('13 nov 2026');
    expect(formatearFecha('2026-01-01')).toBe('1 ene 2026');
    expect(formatearFecha('2026-02-31')).toBe(SIN_FECHA);
  });

  it('vacío → "—"', () => {
    expect(formatearFecha('')).toBe(SIN_FECHA);
    expect(formatearHora(null)).toBe(SIN_FECHA);
  });
});

describe('formatearCorto', () => {
  const ahora = new Date('2026-11-30T20:05:00Z'); // 30 nov, 14:05 CDMX

  it('hora si es del mismo día en la zona del panel', () => {
    expect(formatearCorto('2026-11-30T15:00:00Z', ahora)).toBe('09:00');
  });

  it('día y mes si es de otro día, aunque en UTC coincida', () => {
    // 30 nov 05:00 UTC = 29 nov 23:00 CDMX.
    expect(formatearCorto('2026-11-30T05:00:00Z', ahora)).toBe('29 nov');
  });
});

describe('formatearRelativo', () => {
  const ahora = new Date('2026-11-30T20:05:00Z');

  it('minutos y horas transcurridas', () => {
    expect(formatearRelativo('2026-11-30T20:04:30Z', ahora)).toBe('hace un momento');
    expect(formatearRelativo('2026-11-30T20:00:00Z', ahora)).toBe('hace 5 min');
    expect(formatearRelativo('2026-11-30T17:05:00Z', ahora)).toBe('hace 3 h');
  });

  it('a partir de 24 h o en el futuro, fecha y hora absoluta', () => {
    expect(formatearRelativo('2026-11-29T20:05:00Z', ahora)).toBe('29 nov 2026, 14:05');
    expect(formatearRelativo('2026-11-30T21:05:00Z', ahora)).toBe('30 nov 2026, 15:05');
  });

  it('vacío → "—"', () => {
    expect(formatearRelativo('', ahora)).toBe(SIN_FECHA);
  });
});

describe('aHoraDeParedPanel y aFechaPanel', () => {
  it('instante → hora de pared del panel', () => {
    expect(aHoraDeParedPanel('2026-11-30T20:05:00Z')).toBe('2026-11-30T14:05');
    expect(aFechaPanel('2026-11-30T20:05:00Z')).toBe('2026-11-30');
  });

  it('cambia de día en la frontera de medianoche de CDMX', () => {
    expect(aHoraDeParedPanel('2026-12-01T05:30:00Z')).toBe('2026-11-30T23:30');
    expect(aFechaPanel('2026-12-01T05:30:00Z')).toBe('2026-11-30');
    expect(aFechaPanel('2026-12-01T06:00:00Z')).toBe('2026-12-01');
  });

  it('una fecha de calendario se conserva', () => {
    expect(aFechaPanel('2026-11-13')).toBe('2026-11-13');
  });

  it('vacío o inválido → ""', () => {
    expect(aHoraDeParedPanel(null)).toBe('');
    expect(aHoraDeParedPanel(undefined)).toBe('');
    expect(aHoraDeParedPanel('')).toBe('');
    expect(aHoraDeParedPanel('no-es-fecha')).toBe('');
    expect(aFechaPanel('no-es-fecha')).toBe('');
  });
});

describe('desdeHoraDeParedPanel', () => {
  it('interpreta la hora de pared en la zona del panel y entrega ISO UTC', () => {
    expect(desdeHoraDeParedPanel('2026-11-30T14:05')).toBe('2026-11-30T20:05:00.000Z');
    expect(desdeHoraDeParedPanel('2026-11-30T14:05:30')).toBe('2026-11-30T20:05:30.000Z');
  });

  it('las 23:30 de CDMX ya son el día siguiente en UTC', () => {
    expect(desdeHoraDeParedPanel('2026-11-30T23:30')).toBe('2026-12-01T05:30:00.000Z');
  });

  it('respeta el horario de verano que CDMX tuvo hasta 2022', () => {
    // 15 jul 2021: CDMX estaba en UTC−5.
    expect(desdeHoraDeParedPanel('2021-07-15T12:00')).toBe('2021-07-15T17:00:00.000Z');
    expect(aHoraDeParedPanel('2021-07-15T17:00:00.000Z')).toBe('2021-07-15T12:00');
  });

  it('una hora de pared que no existió en la zona (salto de horario) es inválida', () => {
    // 4 abr 2021: los relojes de CDMX saltaron de 02:00 a 03:00.
    expect(desdeHoraDeParedPanel('2021-04-04T02:30')).toBe('');
  });

  it('ida y vuelta conserva el instante (al minuto)', () => {
    const iso = '2026-11-04T05:59:00.000Z';
    expect(desdeHoraDeParedPanel(aHoraDeParedPanel(iso))).toBe(iso);
  });

  it('vacío, formato distinto o fecha irreal → ""', () => {
    expect(desdeHoraDeParedPanel('')).toBe('');
    expect(desdeHoraDeParedPanel('2026-11-30')).toBe('');
    expect(desdeHoraDeParedPanel('2026-11-30T20:05:00Z')).toBe('');
    expect(desdeHoraDeParedPanel('2026-02-31T10:00')).toBe('');
    expect(desdeHoraDeParedPanel('2026-11-30T24:00')).toBe('');
  });
});

describe('inicio de día, semana y mes en la zona del panel', () => {
  // Lunes 30 nov 2026, 23:30 CDMX (en UTC ya es martes 1 de diciembre).
  const ahora = new Date('2026-12-01T05:30:00Z');

  it('el día empieza a las 00:00 de CDMX', () => {
    expect(inicioDiaPanel(ahora).toISOString()).toBe('2026-11-30T06:00:00.000Z');
  });

  it('la semana empieza el lunes', () => {
    expect(inicioSemanaPanel(ahora).toISOString()).toBe('2026-11-30T06:00:00.000Z');
    expect(inicioSemanaPanel(new Date('2026-12-06T20:00:00Z')).toISOString()).toBe(
      '2026-11-30T06:00:00.000Z',
    );
  });

  it('el mes empieza el día 1 del mes del panel', () => {
    expect(inicioMesPanel(ahora).toISOString()).toBe('2026-11-01T06:00:00.000Z');
  });
});
