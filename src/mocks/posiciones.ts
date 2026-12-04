/*
 * Mock de `listarPosicionesViaje` (DEC-159, corte C, tracer.51). Datos sintéticos.
 *
 * `VJ-1001` (en tránsito) trae dos unidades: `UN-1001` detenida al norte (rumbo y velocidad
 * en 0, valores reales) y `UN-1002` con `rumbo = -1` ("sin rumbo"). `UN-1002` no está en la
 * escolta del viaje: muestra el respaldo al `unidad_id`. Cualquier otro viaje responde lista
 * vacía. El 503 se prueba con `server.use`.
 */
import { http, HttpResponse } from 'msw';

import { API_PREFIX } from '@/lib/constants';
import type { PosicionUnidad } from '@/lib/contracts/posiciones';
import { denegarAccesoViaje } from './alcance';

const MINUTO = 60_000;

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
    },
  ];
}

const VIAJES_CON_POSICION: ReadonlySet<string> = new Set(['VJ-1001']);

export const handlersPosiciones = [
  http.get(`${API_PREFIX}/viajes/:id/posiciones`, ({ params, request }) => {
    const id = params.id as string;
    const denegado = denegarAccesoViaje(request, id, 'viaje.posiciones.ver');
    if (denegado) return denegado;
    return HttpResponse.json({
      viaje_id: id,
      posiciones: VIAJES_CON_POSICION.has(id) ? posicionesDemo() : [],
    });
  }),
];
