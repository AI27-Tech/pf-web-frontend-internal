/*
 * Mock de `listarPosicionesViaje` (DEC-159, corte C; `movimiento` y `direccion` de DEC-165).
 * Datos sintéticos: las direcciones son ficticias, nunca reales.
 *
 * `posicionesDemo` (dos unidades) es la base de las pruebas: `UN-1001` detenida al norte
 * (rumbo y velocidad en 0, valores reales) con dirección, y `UN-1002` en marcha con
 * `rumbo = -1` ("sin rumbo") y sin dirección. `UN-1002` no está en la escolta del viaje:
 * muestra el respaldo al `unidad_id`.
 *
 * `posicionesMovimientoDemo` suma los cuatro valores de `movimiento` y una unidad sin él;
 * es lo que sirve `VJ-1001` en `dev:mock`; `VJ-1006` y `VJ-1010` traen una unidad en marcha. Cualquier otro viaje responde lista vacía. El
 * 503 se prueba con `server.use`.
 */
import { http, HttpResponse } from 'msw';
import { API_PREFIX } from '@/lib/constants';
import type { PosicionUnidad } from '@/lib/contracts/posiciones';
import { denegarAccesoViaje } from './alcance';

const MINUTO = 60_000;

/** Dirección sintética de los mocks; no corresponde a ningún domicilio real. */
export const DIRECCION_DEMO = 'Calle Ficticia 123, Colonia Demo';

/** Posiciones sintéticas relativas a `ahora`: hace 3 min y hace 40 s. */
export function posicionesDemo(ahora: Date = new Date()): PosicionUnidad[] {
  const hace = (ms: number) => new Date(ahora.getTime() - ms).toISOString();
  return [
    {
      unidad_id: 'UN-1001',
      fuente: 'motive',
      objeto: 'unidad',
      lat: 19.4326,
      lon: -99.1332,
      located_at: hace(3 * MINUTO),
      received_at: hace(3 * MINUTO - 2_000),
      rumbo: 0,
      velocidad: 0,
      estado_vehiculo: 'vehicle_stopped',
      movimiento: 'detenido',
      direccion: DIRECCION_DEMO,
    },
    {
      unidad_id: 'UN-1002',
      fuente: 'motive',
      objeto: 'unidad',
      lat: 19.5045,
      lon: -99.2468,
      located_at: hace(40_000),
      received_at: hace(38_000),
      rumbo: -1,
      velocidad: 62,
      estado_vehiculo: 'vehicle_moving',
      movimiento: 'en_marcha',
      direccion: null,
    },
  ];
}

/** Las dos de `posicionesDemo` más `estacionado`, `sin_senal` y una unidad sin `movimiento`. */
export function posicionesMovimientoDemo(ahora: Date = new Date()): PosicionUnidad[] {
  const hace = (ms: number) => new Date(ahora.getTime() - ms).toISOString();
  return [
    ...posicionesDemo(ahora),
    {
      unidad_id: 'UN-1003',
      fuente: 'motive',
      objeto: 'unidad',
      lat: 19.3612,
      lon: -99.1801,
      located_at: hace(180 * MINUTO),
      received_at: hace(180 * MINUTO - 2_000),
      rumbo: 90,
      velocidad: 0,
      estado_vehiculo: 'off',
      movimiento: 'estacionado',
      direccion: 'Avenida Inventada 45, Colonia Ejemplo',
    },
    {
      unidad_id: 'UN-1004',
      fuente: 'motive',
      objeto: 'unidad',
      lat: 19.6021,
      lon: -99.0503,
      located_at: hace(12 * MINUTO),
      received_at: hace(12 * MINUTO - 2_000),
      rumbo: 180,
      velocidad: 48,
      estado_vehiculo: 'vehicle_moving',
      movimiento: 'sin_senal',
    },
    {
      unidad_id: 'UN-1005',
      fuente: 'motive',
      objeto: 'unidad',
      lat: 19.4801,
      lon: -99.0902,
      located_at: hace(MINUTO),
      received_at: hace(MINUTO - 2_000),
      rumbo: 270,
      velocidad: 30,
    },
  ];
}

/**
 * Posición de la escolta de los otros viajes en recorrido de la semilla (`VJ-1006` con `UN-1005`
 * y `VJ-1010` con `UN-1007`), para ver varios viajes en el mapa del dashboard. Sintética.
 */
function posicionOtroViaje(ahora: Date, viajeId: string): PosicionUnidad[] {
  const hace = (ms: number) => new Date(ahora.getTime() - ms).toISOString();
  const datos: Record<
    string,
    Pick<PosicionUnidad, 'unidad_id' | 'lat' | 'lon' | 'rumbo' | 'velocidad'>
  > = {
    'VJ-1006': { unidad_id: 'UN-1005', lat: 19.3925, lon: -99.0707, rumbo: 80, velocidad: 54 },
    'VJ-1010': { unidad_id: 'UN-1007', lat: 19.4702, lon: -99.2113, rumbo: 200, velocidad: 38 },
  };
  const unidad = datos[viajeId];
  if (!unidad) return [];
  return [
    {
      ...unidad,
      fuente: 'motive',
      objeto: 'unidad',
      located_at: hace(30_000),
      received_at: hace(28_000),
      estado_vehiculo: 'vehicle_moving',
      movimiento: 'en_marcha',
    },
  ];
}
function posicionesDe(id: string): PosicionUnidad[] {
  // La demo de `VJ-1001` suma unidades ajenas a su escolta para ver los cuatro estados. Una de
  // ellas usaba `UN-1005`, que es la escolta de `VJ-1006`: se renombra para que dos viajes del
  // mapa del dashboard no compartan unidad.
  if (id === 'VJ-1001') {
    return posicionesMovimientoDemo().map((p) =>
      p.unidad_id === 'UN-1005' ? { ...p, unidad_id: 'UN-1099' } : p,
    );
  }
  return posicionOtroViaje(new Date(), id);
}

export const handlersPosiciones = [
  http.get(`${API_PREFIX}/viajes/:id/posiciones`, ({ params, request }) => {
    const id = params.id as string;
    const denegado = denegarAccesoViaje(request, id, 'viaje.posiciones.ver');
    if (denegado) return denegado;
    return HttpResponse.json({
      viaje_id: id,
      posiciones: posicionesDe(id),
    });
  }),
];
