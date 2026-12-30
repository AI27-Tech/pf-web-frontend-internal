/*
 * Posición de la escolta de VARIOS viajes a la vez, para el mapa del dashboard.
 *
 * El contrato solo tiene la lectura por viaje (`listarPosicionesViaje`); la lectura de flota
 * está pendiente (`.scratch/feat-dashboard-redesign/brief-endpoint-flota.md`). Mientras tanto
 * se hace una lectura por viaje, con las mismas claves de caché que `usePosicionesViaje`
 * (`['viaje', id, 'posiciones']` y `['viaje', id, 'escolta']`): quien abre el viaje reutiliza
 * lo ya leído. Las posiciones se leen cada `POSICIONES_POLLING_MS`; la escolta, que casi no
 * cambia, solo al montar.
 *
 * Mismas reglas que `usePosicionesViaje`: un 403 o 404 invalida solo ese viaje, y un `503` o
 * error degradado conserva la última lectura como «última posición conocida».
 */
import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';
import { useSession } from '@/context/SessionContext';
import { ApiError, esNoEncontrado, esProhibido } from '@/lib/api/errors';
import { listarPosicionesViaje } from '@/lib/api/posiciones';
import { obtenerAsignacion } from '@/lib/api/viajeDetalle';
import { POSICIONES_POLLING_MS } from '@/lib/constants';
import type { PosicionUnidad } from '@/lib/contracts/posiciones';
import type { Unidad } from '@/lib/contracts/unidades';

export interface PosicionesDeViaje {
  readonly viajeId: string;
  readonly posiciones: PosicionUnidad[];
  readonly escolta: Unidad[];
  /** La última lectura fue `503` o degradada: las posiciones son de una lectura anterior. */
  readonly ultimaConocida: boolean;
  readonly error: Error | null;
}

export interface PosicionesViajesHook {
  readonly viajes: readonly PosicionesDeViaje[];
  /** Alguna lectura de posiciones aún no responde por primera vez. */
  readonly cargando: boolean;
}

export function usePosicionesViajes(
  ids: readonly string[],
  opciones: { readonly habilitado: boolean },
): PosicionesViajesHook {
  const { sesion } = useSession();
  const accessToken = sesion?.accessToken ?? '';
  const habilitado = opciones.habilitado && accessToken.length > 0;

  // TODO(flota): una lectura de posiciones y una de escolta por viaje (2N). El Lead acepta ese
  // costo de forma temporal (revisión del PR #60, 2026-12-16) hasta la lectura de flota del `bff`:
  // https://trello.com/c/RGBzHpdh. Al llegar, solo cambia este hook.
  const posicionesQ = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['viaje', id, 'posiciones'],
      queryFn: () => listarPosicionesViaje(id, accessToken),
      retry: false,
      enabled: habilitado,
      refetchInterval: POSICIONES_POLLING_MS,
      refetchIntervalInBackground: false,
    })),
  });
  const escoltaQ = useQueries({
    queries: ids.map((id) => ({
      queryKey: ['viaje', id, 'escolta'],
      queryFn: async () => (await obtenerAsignacion(id, accessToken)).unidades,
      retry: false,
      enabled: habilitado,
    })),
  });

  // `useQueries` devuelve un arreglo nuevo en cada render. El resultado se recalcula solo cuando
  // llegan datos o errores nuevos: así el mapa no reconstruye sus marcas en cada render.
  const huella = [
    ids.join(','),
    ...posicionesQ.map((q) => `${q.dataUpdatedAt}:${q.errorUpdatedAt}:${q.status}`),
    ...escoltaQ.map((q) => q.dataUpdatedAt),
  ].join('|');
  const viajes = useMemo<PosicionesDeViaje[]>(
    () =>
      ids.map((viajeId, i) => {
        const q = posicionesQ[i];
        const error = q?.isError ? (q.error as Error) : null;
        // Un 403 o 404 invalida el recurso; un 503 o degradado conserva la última lectura.
        const invalida = esNoEncontrado(error) || esProhibido(error);
        const posiciones = invalida ? [] : (q?.data?.posiciones ?? []);
        const degradado = error instanceof ApiError && error.kind === 'degradado';
        return {
          viajeId,
          posiciones,
          escolta: escoltaQ[i]?.data ?? [],
          ultimaConocida: degradado && posiciones.length > 0,
          error,
        };
      }),
    // La dependencia es la huella a propósito: `ids`, `posicionesQ` y `escoltaQ` son arreglos
    // nuevos en cada render y reconstruirían las marcas del mapa sin que cambie ningún dato.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [huella],
  );

  return { viajes, cargando: habilitado && posicionesQ.some((q) => q.isPending) };
}
