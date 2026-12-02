/*
 * M14 · acciones sobre una solicitud por estado y rol (matriz de Requirement 14/15).
 *
 * Una acción se ofrece si el rol tiene su capacidad y el estado es de origen válido. La tabla
 * recorre los ocho roles internos en cada estado: un rol que la matriz no nombra no gana nada.
 */
import { describe, expect, it } from 'vitest';
import { ESTADOS_SOLICITUD, type EstadoSolicitud } from '@/lib/contracts/solicitudes';
import { ROLES_INTERNOS } from '@/lib/permisos';
import {
  accionesPermitidas,
  bloqueoAprobacion,
  confirmarPagoBloqueado,
  estadoFijoDeBandeja,
  pagoTardioUsado,
  veDatosComerciales,
  type AccionSolicitud,
} from '@/features/solicitudes/afordancias';
import { APARIENCIA_ESTADO, VARIANTE_ESTADO } from '@/features/solicitudes/estados';
import { aFechaPanel } from '@/lib/fechas';

const ESPERADO: Record<string, Partial<Record<EstadoSolicitud, readonly AccionSolicitud[]>>> = {
  jefe_operativo: { PAGADO: ['aprobar', 'rechazar'] },
  cotizacion: {
    SOLICITADO: ['cotizar'],
    COTIZADO: ['cotizar', 'confirmarPago'],
    PAGADO: ['reprogramar'],
    VENCIDA: ['confirmarPago'],
  },
  administrador: {
    SOLICITADO: ['cotizar'],
    COTIZADO: ['cotizar', 'confirmarPago'],
    PAGADO: ['reprogramar', 'revertirPago', 'aprobar', 'rechazar'],
    VENCIDA: ['confirmarPago'],
  },
};

describe('M14 · accionesPermitidas', () => {
  for (const rol of ROLES_INTERNOS) {
    for (const estado of ESTADOS_SOLICITUD) {
      it(`${rol} en ${estado}`, () => {
        const esperadas = ESPERADO[rol]?.[estado] ?? [];
        expect([...accionesPermitidas(estado, rol)].sort()).toEqual([...esperadas].sort());
      });
    }
  }

  it('un rol sin sesión no tiene acciones', () => {
    for (const estado of ESTADOS_SOLICITUD) {
      expect(accionesPermitidas(estado, undefined)).toEqual([]);
    }
  });
});

describe('M14 · datos comerciales y estado de la bandeja', () => {
  it('solo Cotización y Administrador ven datos comerciales; el Jefe Operativo no', () => {
    const ven = ROLES_INTERNOS.filter((rol) => veDatosComerciales(rol));
    expect([...ven].sort()).toEqual(['administrador', 'cotizacion']);
  });

  it('el Jefe Operativo siempre pide PAGADO; quien ve todo no fija estado', () => {
    expect(estadoFijoDeBandeja('jefe_operativo')).toBe('PAGADO');
    expect(estadoFijoDeBandeja('cotizacion')).toBeUndefined();
    expect(estadoFijoDeBandeja('administrador')).toBeUndefined();
  });
});

describe('M14 · bloqueo de la aprobación (15.3; DEC-148 #68)', () => {
  const ahora = new Date('2026-11-25T12:00:00');

  it('sin fecha y hora del servicio se bloquea por falta de fecha', () => {
    expect(bloqueoAprobacion({ fecha_hora_servicio: null }, ahora)).toBe('sinFecha');
  });

  it('con la fecha ya pasada o igual al instante actual se bloquea por fecha pasada', () => {
    expect(
      bloqueoAprobacion(
        { fecha_hora_servicio: new Date('2026-11-25T11:59:00').toISOString() },
        ahora,
      ),
    ).toBe('fechaPasada');
    expect(bloqueoAprobacion({ fecha_hora_servicio: ahora.toISOString() }, ahora)).toBe(
      'fechaPasada',
    );
  });

  it('con la fecha posterior al instante actual no se bloquea', () => {
    expect(
      bloqueoAprobacion(
        { fecha_hora_servicio: new Date('2026-11-25T12:01:00').toISOString() },
        ahora,
      ),
    ).toBeNull();
  });
});

describe('M14 · pago tardío ya usado (DEC-148 #64)', () => {
  const en = '2026-11-25T12:00:00Z';

  it('se reconoce por la acción pago_confirmado_tardio o por la transición VENCIDA → PAGADO', () => {
    expect(pagoTardioUsado([{ accion: 'pago_confirmado_tardio', en }])).toBe(true);
    expect(
      pagoTardioUsado([{ accion: 'otra', de_estado: 'VENCIDA', a_estado: 'PAGADO', en }]),
    ).toBe(true);
    expect(
      pagoTardioUsado([
        { accion: 'pago_confirmado', de_estado: 'COTIZADO', a_estado: 'PAGADO', en },
      ]),
    ).toBe(false);
    expect(pagoTardioUsado(undefined)).toBe(false);
  });

  it('solo bloquea confirmar el pago en VENCIDA', () => {
    const usado = [{ accion: 'pago_confirmado_tardio', en }];
    expect(confirmarPagoBloqueado('VENCIDA', usado)).toBe(true);
    expect(confirmarPagoBloqueado('COTIZADO', usado)).toBe(false);
    expect(confirmarPagoBloqueado('VENCIDA', [])).toBe(false);
  });
});

describe('M14 · presentación de VENCIDA', () => {
  it('VENCIDA no se pinta como los estados terminales: admite un pago tardío', () => {
    const terminales = ['RECHAZADO_POR_CLIENTE', 'CANCELADO_POR_CLIENTE'] as const;
    for (const terminal of terminales) {
      expect([VARIANTE_ESTADO.VENCIDA, APARIENCIA_ESTADO.VENCIDA]).not.toEqual([
        VARIANTE_ESTADO[terminal],
        APARIENCIA_ESTADO[terminal],
      ]);
    }
    expect(VARIANTE_ESTADO.VENCIDA).toBe('warning');
    expect(APARIENCIA_ESTADO.VENCIDA).toBe('outline');
    // Comparte tono con COTIZADO y se distingue por la apariencia.
    expect(APARIENCIA_ESTADO.COTIZADO).not.toBe(APARIENCIA_ESTADO.VENCIDA);
  });
});

describe('aFechaPanel', () => {
  it('toma el día de calendario en la zona del panel; vacío si no hay valor', () => {
    // 13 nov, 23:30 en Ciudad de México; en UTC ya es 14 de noviembre.
    expect(aFechaPanel('2026-11-14T05:30:00.000Z')).toBe('2026-11-13');
    expect(aFechaPanel(null)).toBe('');
    expect(aFechaPanel('no es fecha')).toBe('');
  });
});
