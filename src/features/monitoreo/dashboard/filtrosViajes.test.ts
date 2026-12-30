import { describe, expect, it } from 'vitest';

import {
  FILTROS_INICIALES,
  filtrarViajes,
  inicioPeriodo,
  type FilaFiltrable,
} from './filtrosViajes';

// Viernes 13 de noviembre de 2026, 15:00 en Ciudad de México (UTC−6). Los cortes se calculan en
// la zona del panel (DEC-156 #6), así que las fechas se fijan como instantes UTC explícitos y las
// pruebas no dependen de la zona horaria de la máquina.
const AHORA = new Date('2026-11-13T21:00:00Z');

/** Filas del reporte: traen cerrado_en, pero el filtro de fecha no lo usa. */
type FilaConCierre = FilaFiltrable & { readonly cerrado_en: string | null };
const FILAS: FilaConCierre[] = [
  // 13 nov, 09:00 CDMX.
  { estado: 'EN_TRANSITO', creado_en: '2026-11-13T15:00:00Z', cerrado_en: null },
  {
    estado: 'CERRADO',
    // 9 nov, 08:00 CDMX → cerrado el 13 nov, 10:00 CDMX.
    creado_en: '2026-11-09T14:00:00Z',
    cerrado_en: '2026-11-13T16:00:00Z',
  },
  {
    estado: 'CERRADO',
    creado_en: '2026-11-02T14:00:00Z',
    cerrado_en: '2026-11-03T16:00:00Z',
  },
  // 31 oct, 23:00 CDMX: en UTC ya es 1 de noviembre, pero en el panel es octubre.
  { estado: 'APROBADO', creado_en: '2026-11-01T05:00:00Z', cerrado_en: null },
];

describe('inicioPeriodo', () => {
  it('«todos» no tiene inicio', () => {
    expect(inicioPeriodo('todos', AHORA)).toBeNull();
  });

  it('«hoy» empieza a las 00:00 de hoy en Ciudad de México', () => {
    expect(inicioPeriodo('hoy', AHORA)).toEqual(new Date('2026-11-13T06:00:00Z'));
  });

  it('«semana» empieza el lunes de la semana', () => {
    expect(inicioPeriodo('semana', AHORA)).toEqual(new Date('2026-11-09T06:00:00Z'));
  });

  it('«mes» empieza el día 1', () => {
    expect(inicioPeriodo('mes', AHORA)).toEqual(new Date('2026-11-01T06:00:00Z'));
  });

  it('a las 23:30 de Ciudad de México sigue siendo el mismo día aunque en UTC ya sea el siguiente', () => {
    expect(inicioPeriodo('hoy', new Date('2026-11-14T05:30:00Z'))).toEqual(
      new Date('2026-11-13T06:00:00Z'),
    );
  });
});

describe('filtrarViajes', () => {
  it('busca por id de viaje sin distinguir mayúsculas ni espacios en los extremos; vacío no filtra', () => {
    const filas = [
      { viaje_id: 'VJ-1001', estado: 'EN_TRANSITO' },
      { viaje_id: 'VJ-1002', estado: 'APROBADO' },
      { estado: 'APROBADO' },
    ];
    expect(filtrarViajes(filas, { ...FILTROS_INICIALES, busqueda: ' vj-1002 ' }, AHORA)).toEqual([
      filas[1],
    ]);
    expect(filtrarViajes(filas, { ...FILTROS_INICIALES, busqueda: '100' }, AHORA)).toEqual([
      filas[0],
      filas[1],
    ]);
    expect(filtrarViajes(filas, { ...FILTROS_INICIALES, busqueda: '   ' }, AHORA)).toEqual(filas);
  });
  it('sin filtros devuelve todas las filas en el mismo orden', () => {
    expect(filtrarViajes(FILAS, FILTROS_INICIALES, AHORA)).toEqual(FILAS);
  });

  it('filtra por estado', () => {
    const filas = filtrarViajes(FILAS, { ...FILTROS_INICIALES, estado: 'CERRADO' }, AHORA);
    expect(filas).toHaveLength(2);
    expect(filas.every((f) => f.estado === 'CERRADO')).toBe(true);
  });

  it('con «hoy» entra solo la fila creada hoy: la cerrada hoy pero creada antes no entra', () => {
    const filas = filtrarViajes(FILAS, { ...FILTROS_INICIALES, periodo: 'hoy' }, AHORA);
    expect(filas.map((f) => f.estado)).toEqual(['EN_TRANSITO']);
  });

  it('con «esta semana» entra si la creación cae en la semana', () => {
    const filas = filtrarViajes(FILAS, { ...FILTROS_INICIALES, periodo: 'semana' }, AHORA);
    expect(filas.map((f) => f.estado)).toEqual(['EN_TRANSITO', 'CERRADO']);
  });

  it('con «este mes» entra si la creación cae en el mes; sin fecha no entra', () => {
    const filas = filtrarViajes(FILAS, { ...FILTROS_INICIALES, periodo: 'mes' }, AHORA);
    expect(filas.map((f) => f.estado)).toEqual(['EN_TRANSITO', 'CERRADO', 'CERRADO']);
  });

  it('filtra por cliente; sin cliente elegido no filtra', () => {
    const filas = [
      { estado: 'ASIGNADO', cliente_id: 'CLI-1' },
      { estado: 'EN_TRANSITO', cliente_id: 'CLI-2' },
      { estado: 'ASIGNADO' },
    ];
    expect(filtrarViajes(filas, { ...FILTROS_INICIALES, cliente: 'CLI-1' }, AHORA)).toEqual([
      { estado: 'ASIGNADO', cliente_id: 'CLI-1' },
    ]);
    expect(filtrarViajes(filas, FILTROS_INICIALES, AHORA)).toEqual(filas);
  });

  it('combina estado, cliente y periodo', () => {
    const filas = [
      { estado: 'ASIGNADO', cliente_id: 'CLI-1', creado_en: '2026-11-13T15:00:00Z' },
      { estado: 'ASIGNADO', cliente_id: 'CLI-2', creado_en: '2026-11-13T15:00:00Z' },
      { estado: 'ASIGNADO', cliente_id: 'CLI-1', creado_en: '2026-11-02T15:00:00Z' },
    ];
    expect(
      filtrarViajes(
        filas,
        { ...FILTROS_INICIALES, estado: 'ASIGNADO', cliente: 'CLI-1', periodo: 'hoy' },
        AHORA,
      ),
    ).toEqual([filas[0]]);
  });

  it('combina estado y periodo', () => {
    const filas = filtrarViajes(
      FILAS,
      { ...FILTROS_INICIALES, estado: 'APROBADO', periodo: 'hoy' },
      AHORA,
    );
    expect(filas).toEqual([]);
  });
});
