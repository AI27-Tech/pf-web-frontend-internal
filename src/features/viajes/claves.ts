/*
 * Claves de React Query de viajes y la invalidación cruzada tras mutar un viaje.
 *
 * - `['viajes', params]`: el listado (bandeja).
 * - `['viaje', id, ...]`: el detalle y lo que cuelga de él (escolta, posiciones).
 */
import type { QueryClient } from '@tanstack/react-query';
import { CLAVE_EMERGENCIAS } from '@/features/emergencias/claves';

/** Prefijo de todas las páginas del listado de viajes. */
export const CLAVE_LISTADO_VIAJES = ['viajes'] as const;

export const claveViaje = (id: string) => ['viaje', id] as const;

interface OpcionesInvalidacion {
  /** El roster cambia (asignar o reasignar escolta). */
  readonly unidades?: boolean;
  /** Las emergencias del viaje pueden cambiar (transición o cierre del viaje). */
  readonly emergencias?: boolean;
  /** Solo cambió el detalle (una condición): no se releen bitácora, posiciones, escolta ni evidencias. */
  readonly soloDetalle?: boolean;
}

/**
 * Refresca lo que depende de un viaje tras mutarlo: su detalle, el listado y, según el caso,
 * el roster y las emergencias. Las consultas inactivas se marcan viejas y se leen al volver.
 */
export function invalidarViaje(
  queryClient: QueryClient,
  id: string,
  opciones: OpcionesInvalidacion = {},
): void {
  void queryClient.invalidateQueries({
    queryKey: claveViaje(id),
    exact: opciones.soloDetalle === true,
  });
  void queryClient.invalidateQueries({ queryKey: CLAVE_LISTADO_VIAJES });
  if (opciones.unidades) void queryClient.invalidateQueries({ queryKey: ['unidades'] });
  if (opciones.emergencias) void queryClient.invalidateQueries({ queryKey: CLAVE_EMERGENCIAS });
}
