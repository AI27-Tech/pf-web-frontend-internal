/*
 * Lectura periódica de la posición de la escolta (DEC-159, corte C).
 *
 * El polling solo corre con el viaje en curso. TanStack Query lo pausa cuando la
 * pestaña no está visible (`refetchIntervalInBackground` en `false` por defecto).
 */

import { useQuery } from '@tanstack/react-query';

import { useSession } from '@/context/SessionContext';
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
  });

  // Misma clave que la ficha técnica: la escolta de ESTE viaje, para el nombre legible.
  const escoltaQuery = useQuery({
    queryKey: ['viaje', id, 'escolta'],
    queryFn: async () => (await obtenerAsignacion(id, accessToken)).unidades,
    retry: false,
    enabled: habilitado,
  });

  return {
    posiciones: posicionesQuery.data?.posiciones ?? [],
    escolta: escoltaQuery.data ?? [],
    cargando: posicionesQuery.isPending,
    error: posicionesQuery.isError ? (posicionesQuery.error as Error) : null,
    reintentar: () => void posicionesQuery.refetch(),
  };
}
