/*
 * Lectura periódica de la posición de la escolta (DEC-159, corte C).
 *
 * El polling solo corre con el viaje en curso. TanStack Query lo pausa cuando la
 * pestaña no está visible (`refetchIntervalInBackground` en `false` por defecto).
 */

import { useQuery } from '@tanstack/react-query';

import { useSession } from '@/context/SessionContext';
import { esNoEncontrado, esProhibido } from '@/lib/api/errors';
import { listarPosicionesViaje } from '@/lib/api/posiciones';
import { obtenerAsignacion } from '@/lib/api/viajeDetalle';
import { POSICIONES_POLLING_MS } from '@/lib/constants';
import type { PosicionUnidad } from '@/lib/contracts/posiciones';
import type { Unidad } from '@/lib/contracts/unidades';

export interface PosicionesViajeHook {
  readonly posiciones: PosicionUnidad[];
  readonly escolta: Unidad[];
  readonly cargando: boolean;
  readonly error: Error | null;
  readonly reintentar: () => void;
}

export function usePosicionesViaje(
  id: string,
  opciones: { readonly habilitado: boolean; readonly enCurso: boolean },
): PosicionesViajeHook {
  const { sesion } = useSession();
  const accessToken = sesion?.accessToken ?? '';
  const habilitado = opciones.habilitado && accessToken.length > 0;

  const posicionesQuery = useQuery({
    queryKey: ['viaje', id, 'posiciones'],
    queryFn: () => listarPosicionesViaje(id, accessToken),
    retry: false,
    enabled: habilitado,
    refetchInterval: opciones.enCurso ? POSICIONES_POLLING_MS : false,
    refetchIntervalInBackground: false,
  });

  // Misma clave que `useFichaTecnica` (ruta de la ficha): la escolta de ESTE viaje, para el
  // nombre legible. Comparten caché, así que se pinta al instante si ya se leyó; como la app
  // no fija `staleTime`, cada montaje revalida `/asignacion` igual que el resto de lecturas.
  const escoltaQuery = useQuery({
    queryKey: ['viaje', id, 'escolta'],
    queryFn: async () => (await obtenerAsignacion(id, accessToken)).unidades,
    retry: false,
    enabled: habilitado,
  });

  const error = posicionesQuery.isError ? (posicionesQuery.error as Error) : null;
  // Un 403 o 404 invalida el recurso: no se conservan posiciones de una lectura anterior.
  const errorInvalidaDatos = esNoEncontrado(error) || esProhibido(error);

  return {
    posiciones: errorInvalidaDatos ? [] : (posicionesQuery.data?.posiciones ?? []),
    escolta: escoltaQuery.data ?? [],
    cargando: posicionesQuery.isPending,
    error,
    reintentar: () => void posicionesQuery.refetch(),
  };
}
