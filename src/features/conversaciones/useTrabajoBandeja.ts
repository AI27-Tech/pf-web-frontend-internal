import { useCallback, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/context/SessionContext';
import { listarTrabajoBandeja, listarTrabajoBandejaSolicitudes } from '@/lib/api/conversaciones';
import { ApiError } from '@/lib/api/errors';
import { CONVERSACIONES_POLLING_MS } from '@/lib/constants';
import type { Conversacion } from '@/lib/contracts/conversaciones';
import { aplicarConversaciones } from './aplicarCambios';
import { claveBandejaConversaciones } from './claves';

/** De dónde sale el trabajo: conversaciones del viaje (ejecutivo) o de la solicitud (cotizacion). */
export type OrigenConversaciones = 'viaje' | 'solicitud';

/** Error de `cargarMas` y la lectura (`dataUpdatedAt`) en la que ocurrió; una lectura nueva lo descarta. */
interface ErrorDePagina {
  readonly error: Error;
  readonly lectura: number;
}
/** Lo que guarda la caché: la lista acumulada y el punto desde el que se pide el siguiente delta. */
interface EstadoBandeja {
  readonly items: Conversacion[];
  readonly revision: number | undefined;
  readonly cursor: string | null;
}

/**
 * Bandeja de trabajo con sondeo incremental. La primera lectura trae la bandeja completa; cada
 * ciclo siguiente pide solo lo posterior a `revision` y lo mezcla con lo que ya hay en la caché.
 * Si el servidor exige resincronizar (`stream_resync_required`) se vuelve a pedir completa.
 * Un fallo del sondeo deja lo mostrado y marca la vista como desactualizada.
 */
export function useTrabajoBandeja(origen: OrigenConversaciones = 'viaje') {
  const listar = origen === 'solicitud' ? listarTrabajoBandejaSolicitudes : listarTrabajoBandeja;
  const { sesion } = useSession();
  const token = sesion?.accessToken ?? '';
  const queryClient = useQueryClient();
  const clave = claveBandejaConversaciones(origen);

  const [cargandoMas, setCargandoMas] = useState(false);
  const [errorMas, setErrorMas] = useState<ErrorDePagina | null>(null);

  const query = useQuery({
    queryKey: clave,
    refetchInterval: CONVERSACIONES_POLLING_MS,
    queryFn: async (): Promise<EstadoBandeja> => {
      const previo = queryClient.getQueryData<EstadoBandeja>(clave);
      const completa = async (): Promise<EstadoBandeja> => {
        const data = await listar(token);
        return { items: data.items, revision: data.revision, cursor: data.cursor_siguiente };
      };
      if (previo?.revision === undefined) return completa();
      try {
        const data = await listar(token, previo.revision);
        // Se mezcla contra la caché vigente, no contra `previo`: si `cargarMas` escribió una
        // página mientras este ciclo estaba en vuelo, se conserva.
        const actual = queryClient.getQueryData<EstadoBandeja>(clave) ?? previo;
        return {
          items: aplicarConversaciones(actual.items, data.items),
          revision: data.revision,
          cursor: data.cursor_siguiente,
        };
      } catch (e) {
        if (e instanceof ApiError && e.codigo === 'stream_resync_required') return completa();
        throw e;
      }
    },
  });

  const cargarMas = useCallback(async () => {
    const estado = queryClient.getQueryData<EstadoBandeja>(clave);
    if (!estado?.cursor || cargandoMas) return;
    setCargandoMas(true);
    setErrorMas(null);
    try {
      const data = await listar(token, undefined, estado.cursor);
      // Se mezcla contra la caché vigente al resolver, no contra `estado`: si un sondeo escribió
      // un delta mientras esta página estaba en vuelo, se conserva. La revisión no retrocede.
      queryClient.setQueryData<EstadoBandeja>(clave, (previo) => ({
        items: aplicarConversaciones(previo?.items ?? estado.items, data.items),
        revision:
          previo?.revision !== undefined && data.revision !== undefined
            ? Math.max(previo.revision, data.revision)
            : (previo?.revision ?? data.revision),
        cursor: data.cursor_siguiente,
      }));
    } catch (e) {
      setErrorMas({
        error: e instanceof Error ? e : new Error('No se pudo cargar más conversaciones'),
        lectura: queryClient.getQueryState(clave)?.dataUpdatedAt ?? 0,
      });
    } finally {
      setCargandoMas(false);
    }
  }, [cargandoMas, clave, listar, queryClient, token]);

  const reintentar = useCallback(async () => {
    setErrorMas(null);
    await query.refetch();
  }, [query]);

  const datos = query.data;
  return {
    items: datos?.items ?? [],
    revision: datos?.revision,
    cursor: datos?.cursor ?? null,
    cargando: query.isPending,
    cargandoMas,
    error: (errorMas?.lectura === query.dataUpdatedAt ? errorMas.error : null) ?? query.error,
    actualizadoEn: datos ? new Date(query.dataUpdatedAt) : null,
    desactualizada: query.isError && datos !== undefined,
    reintentar,
    cargarMas,
  };
}
