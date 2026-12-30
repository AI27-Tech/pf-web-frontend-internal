import { useCallback } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/context/SessionContext';
import { esNoEncontrado, esProhibido, esSesionInvalida } from '@/lib/api/errors';
import {
  ErrorCondicionYaAbierta,
  ErrorEstadiaNoDisponible,
  ErrorEstadiaYaCerrada,
  ErrorIncidenciaNoDisponible,
  abrirIncidencia,
  abrirEstadia,
  cerrarEstadia,
  listarBitacora,
  listarEstadias,
  listarIncidencias,
  registrarEntradaBitacora,
  resolverIncidencia,
} from '@/lib/api/historicoViaje';
import type {
  EntradaBitacoraEntrada,
  EstadiaEntrada,
  IncidenciaEntrada,
  PaginaBitacora,
  PaginaEstadias,
  PaginaIncidencias,
  ResolucionIncidenciaEntrada,
} from '@/lib/contracts/historicoViaje';
import { invalidarViaje } from '../claves';

const historicoKey = (id: string) => ['viaje', id, 'historico'] as const;
const bitacoraKey = (id: string) => [...historicoKey(id), 'bitacora'] as const;
const incidenciasKey = (id: string) => [...historicoKey(id), 'incidencias'] as const;
const estadiasKey = (id: string) => [...historicoKey(id), 'estadias'] as const;

/** Estado plano de una lectura del histórico que consume la presentación. */
export interface HistoricoQueryState<T> {
  readonly datos: T | null;
  readonly cargando: boolean;
  readonly vacio: boolean;
  readonly error: Error | null;
  readonly esNoAutorizado: boolean;
  readonly reintentar: () => void;
}

export interface HistoricoViajeHook {
  readonly bitacora: HistoricoQueryState<PaginaBitacora>;
  readonly estadias: HistoricoQueryState<PaginaEstadias>;
  readonly incidencias: HistoricoQueryState<PaginaIncidencias>;
  readonly registrarNota: (entrada: EntradaBitacoraEntrada) => Promise<void>;
  readonly abrirIncidencia: (entrada: IncidenciaEntrada) => Promise<void>;
  readonly resolverIncidencia: (
    incidenciaId: string,
    entrada: ResolucionIncidenciaEntrada,
  ) => Promise<void>;
  readonly abrirEstadia: (entrada: EstadiaEntrada) => Promise<void>;
  readonly cerrarEstadia: (estadiaId: string) => Promise<void>;
  readonly registrandoNota: boolean;
  readonly abriendoIncidencia: boolean;
  readonly resolviendoIncidencia: boolean;
  readonly abriendoEstadia: boolean;
  readonly cerrandoEstadia: boolean;
  readonly errorMutacion: Error | null;
  /** 401 o sesión cortada en cualquier lectura o acción. */
  readonly esNoAutorizado: boolean;
  /** 403 en una lectura del histórico: sin permiso; la sesión sigue. */
  readonly esProhibido: boolean;
  /** 404 en una lectura: el viaje no existe o queda fuera del alcance (T2). */
  readonly esNoEncontrado: boolean;
}

function toQueryState<T>(query: ReturnType<typeof useQuery<T, Error>>): HistoricoQueryState<T> {
  return {
    datos: query.data ?? null,
    cargando: query.isPending,
    vacio: query.isSuccess && query.data !== undefined,
    error: query.isError ? query.error : null,
    esNoAutorizado: esSesionInvalida(query.error),
    reintentar: () => void query.refetch(),
  };
}

/**
 * Lee todas las páginas de una lista paginada por cursor, en el orden del servidor.
 * Sin seguir el cursor, las entradas nuevas (al final del listado) nunca se verían.
 */
async function leerTodasLasPaginas<T>(
  leerPagina: (
    cursor: string | undefined,
  ) => Promise<{ items: T[]; cursor_siguiente: string | null }>,
): Promise<{ items: T[]; cursor_siguiente: null }> {
  const items: T[] = [];
  let cursor: string | undefined;
  for (;;) {
    const pagina = await leerPagina(cursor);
    items.push(...pagina.items);
    const siguiente = pagina.cursor_siguiente ?? undefined;
    // Un cursor que no avanza significaría un bucle: se corta en vez de pedirlo otra vez.
    if (siguiente === undefined || siguiente === cursor) break;
    cursor = siguiente;
  }
  return { items, cursor_siguiente: null };
}

export function useHistoricoViaje(id: string): HistoricoViajeHook {
  const { sesion } = useSession();
  const accessToken = sesion?.accessToken ?? '';
  const queryClient = useQueryClient();

  const bitacoraQuery = useQuery({
    queryKey: bitacoraKey(id),
    queryFn: () => leerTodasLasPaginas((cursor) => listarBitacora(id, accessToken, cursor)),
    retry: false,
  });
  const incidenciasQuery = useQuery({
    queryKey: incidenciasKey(id),
    queryFn: () => leerTodasLasPaginas((cursor) => listarIncidencias(id, accessToken, cursor)),
    retry: false,
  });
  const estadiasQuery = useQuery({
    queryKey: estadiasKey(id),
    queryFn: () => leerTodasLasPaginas((cursor) => listarEstadias(id, accessToken, cursor)),
    retry: false,
  });

  const notaMutation = useMutation({
    mutationFn: (entrada: EntradaBitacoraEntrada) =>
      registrarEntradaBitacora(id, entrada, accessToken),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: bitacoraKey(id) }),
  });
  // Un 409 (otra incidencia abierta) o un 404 (estadía ya cerrada, incidencia ya resuelta)
  // dicen que la lista en pantalla quedó vieja: se relee para mostrar el estado real.
  const incidenciaMutation = useMutation({
    mutationFn: (entrada: IncidenciaEntrada) => abrirIncidencia(id, entrada, accessToken),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: incidenciasKey(id) });
      // Incidencias y estadías son condiciones del viaje: el detalle y el listado deben enterarse.
      invalidarViaje(queryClient, id, { soloDetalle: true });
    },
    onError: (error) => {
      if (error instanceof ErrorCondicionYaAbierta) {
        void queryClient.invalidateQueries({ queryKey: incidenciasKey(id) });
      }
    },
  });
  const resolverMutation = useMutation({
    mutationFn: ({
      incidenciaId,
      entrada,
    }: {
      incidenciaId: string;
      entrada: ResolucionIncidenciaEntrada;
    }) => resolverIncidencia(id, incidenciaId, entrada, accessToken),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: incidenciasKey(id) });
      // Incidencias y estadías son condiciones del viaje: el detalle y el listado deben enterarse.
      invalidarViaje(queryClient, id, { soloDetalle: true });
    },
    onError: (error) => {
      if (error instanceof ErrorIncidenciaNoDisponible) {
        void queryClient.invalidateQueries({ queryKey: incidenciasKey(id) });
      }
    },
  });
  const estadiaMutation = useMutation({
    mutationFn: (entrada: EstadiaEntrada) => abrirEstadia(id, entrada, accessToken),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: estadiasKey(id) });
      // Incidencias y estadías son condiciones del viaje: el detalle y el listado deben enterarse.
      invalidarViaje(queryClient, id, { soloDetalle: true });
    },
  });
  const cierreMutation = useMutation({
    mutationFn: (estadiaId: string) => cerrarEstadia(id, estadiaId, accessToken),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: estadiasKey(id) });
      // Incidencias y estadías son condiciones del viaje: el detalle y el listado deben enterarse.
      invalidarViaje(queryClient, id, { soloDetalle: true });
    },
    onError: (error) => {
      if (error instanceof ErrorEstadiaYaCerrada || error instanceof ErrorEstadiaNoDisponible) {
        void queryClient.invalidateQueries({ queryKey: estadiasKey(id) });
      }
    },
  });

  const registrarNota = useCallback(
    (entrada: EntradaBitacoraEntrada) => notaMutation.mutateAsync(entrada).then(() => undefined),
    [notaMutation],
  );
  const abrirIncidenciaHandler = useCallback(
    (entrada: IncidenciaEntrada) => incidenciaMutation.mutateAsync(entrada).then(() => undefined),
    [incidenciaMutation],
  );
  const resolverIncidenciaHandler = useCallback(
    (incidenciaId: string, entrada: ResolucionIncidenciaEntrada) =>
      resolverMutation.mutateAsync({ incidenciaId, entrada }).then(() => undefined),
    [resolverMutation],
  );
  const abrirEstadiaHandler = useCallback(
    (entrada: EstadiaEntrada) => estadiaMutation.mutateAsync(entrada).then(() => undefined),
    [estadiaMutation],
  );
  const cerrarEstadiaHandler = useCallback(
    (estadiaId: string) => cierreMutation.mutateAsync(estadiaId).then(() => undefined),
    [cierreMutation],
  );

  const errorMutacion =
    [
      notaMutation.error,
      incidenciaMutation.error,
      resolverMutation.error,
      estadiaMutation.error,
      cierreMutation.error,
    ].find((error): error is Error => error instanceof Error) ?? null;

  const esNoAutorizado = [
    bitacoraQuery.error,
    incidenciasQuery.error,
    estadiasQuery.error,
    errorMutacion,
  ].some(esSesionInvalida);
  // Solo las lecturas bloquean la vista; un 403 de una acción se avisa con su toast.
  const esProhibidoHistorico = [
    bitacoraQuery.error,
    incidenciasQuery.error,
    estadiasQuery.error,
  ].some(esProhibido);

  return {
    bitacora: toQueryState(bitacoraQuery),
    estadias: toQueryState(estadiasQuery),
    incidencias: toQueryState(incidenciasQuery),
    registrarNota,
    abrirIncidencia: abrirIncidenciaHandler,
    resolverIncidencia: resolverIncidenciaHandler,
    abrirEstadia: abrirEstadiaHandler,
    cerrarEstadia: cerrarEstadiaHandler,
    registrandoNota: notaMutation.isPending,
    abriendoIncidencia: incidenciaMutation.isPending,
    resolviendoIncidencia: resolverMutation.isPending,
    abriendoEstadia: estadiaMutation.isPending,
    cerrandoEstadia: cierreMutation.isPending,
    errorMutacion,
    esNoAutorizado,
    esProhibido: esProhibidoHistorico,
    esNoEncontrado: [bitacoraQuery.error, incidenciasQuery.error, estadiasQuery.error].some(
      esNoEncontrado,
    ),
  };
}
