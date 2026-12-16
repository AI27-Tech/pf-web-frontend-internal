/*
 * Marcas del mapa del dashboard: cada unidad de la escolta de un viaje en curso queda ligada al
 * número de su viaje.
 */
import { describe, expect, it } from 'vitest';
import { construirMarcas } from '@/features/monitoreo/dashboard/marcasMapa';
import type { PosicionesDeViaje } from '@/features/viajes/posiciones/usePosicionesViajes';
import type { PosicionUnidad } from '@/lib/contracts/posiciones';
import type { Unidad } from '@/lib/contracts/unidades';

const posicion = (unidad_id: string, extra: Partial<PosicionUnidad> = {}): PosicionUnidad => ({
  unidad_id,
  fuente: 'motive',
  objeto: 'unidad',
  lat: 19.4,
  lon: -99.1,
  located_at: '2026-12-15T18:00:00.000Z',
  received_at: '2026-12-15T18:00:02.000Z',
  ...extra,
});
const unidad = (id: string, economico: string): Unidad =>
  ({
    id,
    vehiculo_id: `V-${id}`,
    vehiculo: { economico },
    custodios_ids: [],
  }) as unknown as Unidad;
const viaje = (viajeId: string, parte: Partial<PosicionesDeViaje> = {}): PosicionesDeViaje => ({
  viajeId,
  posiciones: [],
  escolta: [],
  ultimaConocida: false,
  error: null,
  ...parte,
});
const SIN_APERTURA = {
  seleccionado: null,
  fichaExpandida: true,
  tracto: null,
  tractoCargando: false,
};

describe('construirMarcas', () => {
  const viajes = [
    viaje('VJ-1', { posiciones: [posicion('UN-1')], escolta: [unidad('UN-1', 'P-101')] }),
    viaje('VJ-2', { posiciones: [posicion('UN-2')], escolta: [unidad('UN-2', 'P-102')] }),
    viaje('VJ-3'),
  ];

  it('rotula cada punto con el número de su viaje y liga la unidad a ese viaje', () => {
    const { marcas, viajePorUnidad, primeraUnidadPorViaje } = construirMarcas(viajes, SIN_APERTURA);
    expect(marcas.map((m) => m.etiqueta)).toEqual(['VJ-1', 'VJ-2']);
    expect(viajePorUnidad.get('UN-2')).toBe('VJ-2');
    expect(primeraUnidadPorViaje.get('VJ-1')).toBe('UN-1');
    // Un viaje sin posición no tiene punto.
    expect(primeraUnidadPorViaje.has('VJ-3')).toBe(false);
  });

  it('sin viaje abierto todos los puntos llevan su línea y ninguno el botón de mostrar', () => {
    const { marcas } = construirMarcas(viajes, SIN_APERTURA);
    for (const marca of marcas) {
      expect(marca.secciones).toHaveLength(1);
      expect(marca.secciones?.[0]?.enLinea).toBe(true);
      expect(marca.alternable).toBeUndefined();
    }
    expect(marcas[1]?.secciones?.[0]?.filas.map((f) => f.valor)).toEqual(['VJ-2', 'P-102']);
  });

  it('con un viaje abierto solo sus puntos traen la ficha completa y el botón', () => {
    const { marcas } = construirMarcas(viajes, { ...SIN_APERTURA, seleccionado: 'VJ-2' });
    const [otro, abierto] = marcas;
    expect(otro?.secciones?.[0]?.enLinea).toBe(true);
    expect(otro?.alternable).toBeUndefined();
    expect(abierto?.secciones?.map((s) => s.titulo)).toEqual(['Escolta', 'Posición', 'Tracto']);
    expect(abierto?.alternable).toEqual({ expandida: true });
  });

  it('la ficha compacta lleva la dirección debajo solo si viene', () => {
    const { marcas } = construirMarcas(
      [
        viaje('VJ-1', {
          posiciones: [posicion('UN-1', { direccion: 'Av. Reforma 1, CDMX' })],
          escolta: [unidad('UN-1', 'P-101')],
        }),
        viaje('VJ-2', { posiciones: [posicion('UN-2')], escolta: [unidad('UN-2', 'P-102')] }),
      ],
      SIN_APERTURA,
    );
    expect(marcas[0]?.secciones?.[0]).toMatchObject({
      enLinea: true,
      nota: 'Av. Reforma 1, CDMX',
    });
    expect(marcas[0]?.secciones?.[0]?.filas.map((f) => f.valor)).toEqual(['VJ-1', 'P-101']);
    expect(marcas[1]?.secciones?.[0]?.nota).toBeUndefined();
  });

  it('una unidad fuera de la escolta se rotula con su id y no trae ficha', () => {
    const { marcas } = construirMarcas(
      [viaje('VJ-1', { posiciones: [posicion('UN-9')] })],
      SIN_APERTURA,
    );
    expect(marcas[0]?.etiqueta).toBe('UN-9');
    expect(marcas[0]?.secciones).toBeUndefined();
  });

  it('marca la última posición conocida y la señal perdida de cada unidad', () => {
    const { marcas } = construirMarcas(
      [
        viaje('VJ-1', {
          ultimaConocida: true,
          posiciones: [posicion('UN-1', { movimiento: 'sin_senal' })],
          escolta: [unidad('UN-1', 'P-101')],
        }),
        viaje('VJ-2', { posiciones: [posicion('UN-2')], escolta: [unidad('UN-2', 'P-102')] }),
      ],
      SIN_APERTURA,
    );
    expect(marcas[0]).toMatchObject({ ultimaConocida: true, sinSenal: true });
    expect(marcas[1]?.ultimaConocida).toBe(false);
    expect(marcas[1]?.sinSenal).toBeUndefined();
  });
});
