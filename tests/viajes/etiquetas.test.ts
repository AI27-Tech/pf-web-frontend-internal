/*
 * Cobertura de etiquetas: cada valor de los enums que el panel muestra tiene texto en español
 * y variante de Badge. Si el contrato agrega un valor, esta prueba (y el `Record` del mapa) obliga
 * a decidir cómo se ve antes de publicarlo.
 */
import { describe, expect, it } from 'vitest';
import { CondicionViaje, ESTADOS_VIAJE } from '@/lib/contracts/viajes';
import { ESTADO_BADGE } from '@/features/monitoreo/dashboard/estadoBadge';
import { nombreEstado } from '@/features/viajes/detalle/seguimiento';
import {
  ETIQUETA_CONDICION,
  TIPOS_UNIDAD,
  etiquetaCondicion,
  etiquetaTipoUnidad,
  varianteCondicion,
} from '@/features/viajes/etiquetas';

const TOKEN = /^[A-Z]+(_[A-Z]+)*$/;

describe('estado del viaje', () => {
  it.each(ESTADOS_VIAJE)('%s tiene nombre legible y variante de Badge', (estado) => {
    expect(nombreEstado(estado)).not.toBe(estado);
    expect(nombreEstado(estado)).not.toMatch(TOKEN);
    expect(ESTADO_BADGE[estado]).toBeDefined();
  });

  it('un token desconocido se muestra tal cual', () => {
    expect(nombreEstado('ESTADO_NUEVO')).toBe('ESTADO_NUEVO');
  });
});

describe('condición del viaje', () => {
  it.each(Object.values(CondicionViaje))('%s tiene etiqueta y variante', (condicion) => {
    expect(ETIQUETA_CONDICION[condicion]).toBeTruthy();
    expect(etiquetaCondicion(condicion)).not.toMatch(TOKEN);
    expect(varianteCondicion(condicion)).not.toBe('neutral');
  });

  it('un token desconocido se muestra tal cual y en neutral', () => {
    expect(etiquetaCondicion('NUEVA')).toBe('NUEVA');
    expect(varianteCondicion('NUEVA')).toBe('neutral');
  });
});

describe('tipo de unidad', () => {
  it.each(TIPOS_UNIDAD)('%s tiene etiqueta en español', (tipo) => {
    expect(etiquetaTipoUnidad(tipo)).toMatch(/^[A-Z]/);
  });

  it('un tipo desconocido se muestra tal cual', () => {
    expect(etiquetaTipoUnidad('dron')).toBe('dron');
  });
});
