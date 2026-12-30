import { useCallback, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/context/SessionContext';
import { esSesionFinalizada, listarBandejaEmergencias } from '@/lib/api/emergencias';
import { EMERGENCIAS_POLLING_MS } from '@/lib/constants';
import type { EmergenciaReaccion } from '@/lib/contracts/emergencias';
import { CLAVE_BANDEJA_EMERGENCIAS } from './claves';

/** Error de `cargarMas` y la lectura (`dataUpdatedAt`) en la que ocurrió; una lectura nueva lo descarta. */
interface ErrorDePagina {
  readonly error: Error;
  readonly lectura: number;
}
/** Lo que guarda la caché: los casos de las páginas cargadas y el cursor de la siguiente. */
interface EstadoBandeja {
  readonly items: EmergenciaReaccion[];
  readonly cursor: string | null;
  /** Páginas cargadas: cada ciclo de sondeo las vuelve a pedir todas. */
  readonly paginas: number;
}

const BANDEJA_VACIA: EstadoBandeja = { items: [], cursor: null, paginas: 1 };

/**
 * Bandeja de Reacción: carga inicial, sondeo y paginación por cursor.
 *
 * La bandeja no trae `revision` de colección. Cada ciclo de sondeo vuelve a pedir
 * todas las páginas ya cargadas (por cursor), así que un caso que desaparece (p. ej.
 * cerrado) sale de la lista y las páginas siguientes se conservan. Un fallo del
 * sondeo deja lo mostrado y marca la vista como desactualizada (Req 10.4).
 */
export function useBandejaEmergencias() {
  const { sesion } = useSession();
  const token = sesion?.accessToken ?? '';
  const queryClient = useQueryClient();

  const [cargandoMas, setCargandoMas] = useState(false);
  const [errorMas, setErrorMas] = useState<ErrorDePagina | null>(null);

  const query = useQuery({
    queryKey: CLAVE_BANDEJA_EMERGENCIAS,
    refetchInterval: EMERGENCIAS_POLLING_MS,
    queryFn: async (): Promise<EstadoBandeja> => {
      const previo = queryClient.getQueryData<EstadoBandeja>(CLAVE_BANDEJA_EMERGENCIAS);
      try {
        const primera = await listarBandejaEmergencias(token);
        let items = primera.items;
        let siguiente = primera.cursor_siguiente;
        let paginas = 1;
        while (siguiente && paginas < (previo?.paginas ?? 1)) {
          const pagina = await listarBandejaEmergencias(token, siguiente);
          items = [...items, ...pagina.items];
          siguiente = pagina.cursor_siguiente;
          paginas += 1;
        }
        return { items, cursor: siguiente, paginas };
      } catch (e) {
        // Una sesión finalizada la maneja el AppShell; no se muestra error en la vista.
        if (esSesionFinalizada(e)) return previo ?? BANDEJA_VACIA;
        throw e;
      }
    },
  });

  const cargarMas = useCallback(async () => {
    const estado = queryClient.getQueryData<EstadoBandeja>(CLAVE_BANDEJA_EMERGENCIAS);
    if (!estado?.cursor || cargandoMas) return;
    setCargandoMas(true);
    setErrorMas(null);
    try {
      const pagina = await listarBandejaEmergencias(token, estado.cursor);
      queryClient.setQueryData<EstadoBandeja>(CLAVE_BANDEJA_EMERGENCIAS, {
        items: [...estado.items, ...pagina.items],
        cursor: pagina.cursor_siguiente,
        paginas: estado.paginas + 1,
      });
    } catch (e) {
      setErrorMas({
        error: e instanceof Error ? e : new Error('No se pudieron cargar más casos'),
        lectura: queryClient.getQueryState(CLAVE_BANDEJA_EMERGENCIAS)?.dataUpdatedAt ?? 0,
      });
    } finally {
      setCargandoMas(false);
    }
  }, [cargandoMas, queryClient, token]);

  const reintentar = useCallback(async () => {
    setErrorMas(null);
    await query.refetch();
  }, [query]);

  const datos = query.data;
  return {
    items: datos?.items ?? BANDEJA_VACIA.items,
    cursor: datos?.cursor ?? null,
    cargando: query.isPending,
    cargandoMas,
    error: (errorMas?.lectura === query.dataUpdatedAt ? errorMas.error : null) ?? query.error,
    actualizadoEn: datos ? new Date(query.dataUpdatedAt) : null,
    desactualizada: query.isError,
    reintentar,
    cargarMas,
  };
}
