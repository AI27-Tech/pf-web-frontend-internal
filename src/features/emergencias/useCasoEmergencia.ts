import { useCallback, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/context/SessionContext';
import {
  esSesionFinalizada,
  listarNotasEmergencia,
  obtenerEmergencia,
} from '@/lib/api/emergencias';
import { EMERGENCIAS_POLLING_MS } from '@/lib/constants';
import type { DetalleEmergenciaReaccion, NotaEmergencia } from '@/lib/contracts/emergencias';
import { claveCasoEmergencia } from './claves';
import { describirCambio } from './etiquetas';

/** Error de `cargarMasNotas` y la lectura (`dataUpdatedAt`) en la que ocurrió; una lectura nueva lo descarta. */
interface ErrorDePagina {
  readonly error: Error;
  readonly lectura: number;
}
/** Lo que guarda la caché por caso. */
interface EstadoCaso {
  readonly detalle: DetalleEmergenciaReaccion;
  readonly notas: NotaEmergencia[];
  readonly cursorNotas: string | null;
  /** Texto del último cambio de estado o responsable detectado entre dos lecturas (Req 10.8). */
  readonly anuncio: string;
}

/**
 * Detalle y notas de un caso. Se actualiza por sondeo. Un fallo conserva lo ya mostrado
 * y marca la vista como desactualizada (Req 10.4). Si cambia el estado o el responsable
 * en una consulta, deja un texto para anunciarlo (Req 10.8).
 */
export function useCasoEmergencia(eid: string | undefined) {
  const { sesion, usuario } = useSession();
  const token = sesion?.accessToken ?? '';
  const sujetoId = usuario?.id ?? '';
  const queryClient = useQueryClient();
  const clave = claveCasoEmergencia(eid);

  const [cargandoMasNotas, setCargandoMasNotas] = useState(false);
  const [errorNotas, setErrorNotas] = useState<ErrorDePagina | null>(null);

  const query = useQuery({
    queryKey: clave,
    enabled: Boolean(eid),
    refetchInterval: EMERGENCIAS_POLLING_MS,
    queryFn: async (): Promise<EstadoCaso | null> => {
      if (!eid) return null;
      const previo = queryClient.getQueryData<EstadoCaso | null>(clave) ?? null;
      try {
        const [detalle, pagina] = await Promise.all([
          obtenerEmergencia(eid, token),
          listarNotasEmergencia(eid, token),
        ]);
        // La primera lectura de un caso no se compara con nada: no hay anuncio.
        const texto = previo ? describirCambio(previo.detalle.caso, detalle.caso, sujetoId) : '';
        return {
          detalle,
          notas: pagina.items,
          cursorNotas: pagina.cursor_siguiente,
          anuncio: texto || (previo?.anuncio ?? ''),
        };
      } catch (e) {
        // Una sesión finalizada la maneja el AppShell; no se muestra error en la vista.
        if (esSesionFinalizada(e)) return previo;
        throw e;
      }
    },
  });

  const estado = query.data ?? null;

  const cargarMasNotas = useCallback(async () => {
    const actual = queryClient.getQueryData<EstadoCaso | null>(clave);
    if (!eid || !actual?.cursorNotas || cargandoMasNotas) return;
    setCargandoMasNotas(true);
    setErrorNotas(null);
    try {
      const pagina = await listarNotasEmergencia(eid, token, actual.cursorNotas);
      queryClient.setQueryData<EstadoCaso | null>(clave, (previo) =>
        previo
          ? {
              ...previo,
              notas: [...previo.notas, ...pagina.items],
              cursorNotas: pagina.cursor_siguiente,
            }
          : previo,
      );
    } catch (e) {
      if (esSesionFinalizada(e)) return;
      setErrorNotas({
        error: e instanceof Error ? e : new Error('No se pudieron cargar más notas'),
        lectura: queryClient.getQueryState(clave)?.dataUpdatedAt ?? 0,
      });
    } finally {
      setCargandoMasNotas(false);
    }
  }, [cargandoMasNotas, clave, eid, queryClient, token]);

  const recargar = useCallback(async () => {
    setErrorNotas(null);
    await query.refetch();
  }, [query]);

  return {
    detalle: estado?.detalle ?? null,
    notas: estado?.notas ?? EMPTY_NOTAS,
    hayMasNotas: estado?.cursorNotas != null,
    cargando: Boolean(eid) && query.isPending,
    cargandoMasNotas,
    error: (errorNotas?.lectura === query.dataUpdatedAt ? errorNotas.error : null) ?? query.error,
    actualizadoEn: estado ? new Date(query.dataUpdatedAt) : null,
    desactualizada: query.isError,
    anuncio: estado?.anuncio ?? '',
    recargar,
    cargarMasNotas,
  };
}

const EMPTY_NOTAS: NotaEmergencia[] = [];
