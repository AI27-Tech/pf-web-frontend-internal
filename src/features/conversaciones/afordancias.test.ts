import { describe, expect, it } from 'vitest';
import { capacidades, esEscribible } from './afordancias';
import type { Conversacion } from '@/lib/contracts/conversaciones';

const base = {
  id: 'c',
  viaje_id: 'v',
  cliente_id: 'cl',
  estado: 'abierta',
  ultima_secuencia: 1,
  version_reclamo: 2,
  abierta_en: '2026-01-01T00:00:00Z',
} as Conversacion;

describe('capacidades de conversación', () => {
  it('permite reclamar en pool y no responder', () => {
    const c = capacidades(base, 'yo');
    expect(c.puedeReclamar).toBe(true);
    expect(c.puedeResponder).toBe(false);
    expect(c.razonCompositor).toBe('en_pool');
  });
  it('solo habilita acciones al responsable', () => {
    const propia = {
      ...base,
      reclamo_activo: {
        id: 'r',
        conversacion_id: 'c',
        responsable_id: 'yo',
        version: 2,
        abierto_en: base.abierta_en,
      },
    };
    const otra = { ...base, reclamo_activo: { ...propia.reclamo_activo, responsable_id: 'otro' } };
    expect(capacidades(propia, 'yo').puedeResponder).toBe(true);
    expect(capacidades(otra, 'yo').puedeResponder).toBe(false);
  });
  it('prioriza solo lectura', () => {
    expect(capacidades({ ...base, estado: 'cerrada' }, 'yo').razonCompositor).toBe('solo_lectura');
  });
});

const AHORA = Date.parse('2026-11-25T12:00:00Z');
const reclamo = (responsable: string) => ({
  id: 'r',
  conversacion_id: 'c',
  responsable_id: responsable,
  version: 2,
  abierto_en: base.abierta_en,
});

describe('C-1 · ventana de escritura (`escritura_hasta`)', () => {
  const propia = { ...base, reclamo_activo: reclamo('yo') };

  it('abierta con la ventana vencida es solo lectura', () => {
    const vencida = { ...propia, escritura_hasta: '2026-11-25T11:59:59Z' };
    expect(esEscribible(vencida, AHORA)).toBe(false);
    const c = capacidades(vencida, 'yo', { ahora: AHORA });
    expect(c.puedeResponder).toBe(false);
    expect(c.puedeDevolverAlPool).toBe(false);
    expect(c.puedeTransferir).toBe(false);
    expect(c.razonCompositor).toBe('solo_lectura');
  });

  it('abierta con la ventana vigente o sin límite admite escritura', () => {
    const vigente = { ...propia, escritura_hasta: '2026-11-25T12:00:01Z' };
    expect(capacidades(vigente, 'yo', { ahora: AHORA }).puedeResponder).toBe(true);
    expect(
      capacidades({ ...propia, escritura_hasta: null }, 'yo', { ahora: AHORA }).puedeResponder,
    ).toBe(true);
  });

  it('el límite exacto ya no admite escritura (mensajeria exige `escritura_hasta > ahora`)', () => {
    const exacta = { ...propia, escritura_hasta: '2026-11-25T12:00:00Z' };
    expect(esEscribible(exacta, AHORA)).toBe(false);
  });
});

describe('S-1/S-2 · reclamo e intervención por rol', () => {
  it('sin capacidad de reclamar no se ofrece Reclamar en el pool', () => {
    expect(capacidades(base, 'adm', { rolReclama: false }).puedeReclamar).toBe(false);
  });

  it('quien interviene responde en el pool, sin razón que bloquee el compositor', () => {
    const c = capacidades(base, 'adm', { rolReclama: false, rolInterviene: true });
    expect(c.puedeResponder).toBe(true);
    expect(c.razonCompositor).toBeNull();
    // Sin reclamo activo no hay nada que transferir.
    expect(c.puedeTransferir).toBe(false);
    expect(c.puedeDevolverAlPool).toBe(false);
    expect(c.puedeMarcarAtendida).toBe(false);
  });

  it('quien interviene transfiere el reclamo de otra persona, pero no lo devuelve', () => {
    const ajena = { ...base, reclamo_activo: reclamo('otro') };
    const c = capacidades(ajena, 'adm', { rolReclama: false, rolInterviene: true });
    expect(c.puedeResponder).toBe(true);
    expect(c.puedeTransferir).toBe(true);
    expect(c.puedeDevolverAlPool).toBe(false);
  });

  it('por omisión nadie interviene: el reclamo ajeno bloquea', () => {
    const ajena = { ...base, reclamo_activo: reclamo('otro') };
    const c = capacidades(ajena, 'yo');
    expect(c.puedeResponder).toBe(false);
    expect(c.puedeTransferir).toBe(false);
    expect(c.razonCompositor).toBe('reclamada_por_otro');
  });
});
