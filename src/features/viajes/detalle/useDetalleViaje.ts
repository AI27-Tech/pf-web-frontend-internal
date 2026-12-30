/*
 * Hook de datos del detalle del viaje (E8-T8, E8-T10).
 *
 * Conecta la lectura del detalle, el roster y las mutaciones con TanStack Query,
 * exponiendo un contrato plano que la presentación consume sin depender de Query.
 * La consulta del roster se habilita solo cuando el modal de asignación está
 * abierto, para no pedir datos que la pantalla todavía no necesita.
 */

import { useCallback } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/context/SessionContext';
import { listarTodosClientes } from '@/lib/api/clientes';
import { listarTodasUnidades } from '@/lib/api/unidades';
import type { Cliente } from '@/lib/contracts/clientes';
import { ApiError, esNoEncontrado, esProhibido, esSesionInvalida } from '@/lib/api/errors';
import { entradaDeCierre, type MotivoCierre } from '@/lib/contracts/cierreViaje';
import {
  asignarEscolta,
  completarFechaHora,
  fijarEta,
  obtenerDetalle,
  transicionar,
} from '@/lib/api/viajeDetalle';
import type { Unidad } from '@/lib/contracts/unidades';
import type { EstadoViaje, ViajeDetalle, ViajeInterno } from '@/lib/contracts/viajeDetalle';

import { fechaHoraAISO } from '../crear/adaptadorCrearViaje';
import { accionesDesde } from './accionesTransicion';
import { invalidarViaje } from '../claves';
import { detailRefreshInterval } from './detailRefresh';
import {
  recordRefreshFailure,
  refreshFailures,
  resetRefreshFailures,
  STALE_AFTER_FAILURES,
} from './refreshFailures';

export interface UseDetalleViajeOptions {
  /** Habilita la lectura del roster cuando el formulario de asignación está abierto. */
  readonly habilitarRoster?: boolean;
}

/** Contrato plano que la presentación consume. */
export interface DetalleViajeHook {
  /** Viaje interno: id, estado, origen, destinos, eta_estimado, condiciones_activas. */
  readonly viaje: ViajeInterno | null;
  /** Condiciones activas del viaje (dato separado del estado). */
  readonly condicionesActivas: ViajeDetalle['condiciones_activas'];
  /** Canal con el proveedor de GPS (E2-T15). `undefined` = sin información, no es aviso. */
  readonly canal: ViajeDetalle['canal'];
  /** Acciones (transiciones) permitidas derivadas del estado actual. */
  readonly acciones: EstadoViaje[];
  /** true mientras la petición de lectura está en curso y no hay datos. */
  readonly cargando: boolean;
  /**
   * Error de la carga inicial, o null si no hubo. Un fallo de un refresco con datos
   * previos no aparece aquí: el detalle se conserva (E2-T14).
   */
  readonly error: Error | null;
  /**
   * true si el refresco falló de forma seguida (`STALE_AFTER_FAILURES` veces) y se
   * muestra el último detalle recibido. Se retira con el primer refresco exitoso.
   */
  readonly desactualizado: boolean;
  /** true si cualquier operación activa requiere delegar la sesión. */
  readonly esNoAutorizado: boolean;
  /** true si el detalle respondió 403: sin permiso para este viaje; la sesión sigue. */
  readonly esProhibido: boolean;
  /** true si el detalle respondió 404: el viaje no existe o queda fuera del alcance (T2). */
  readonly esNoEncontrado: boolean;
  /** Reintenta la lectura del detalle. */
  readonly reintentar: () => void;
  /** Transiciona el viaje a un nuevo estado. Invalida la lectura. */
  readonly transicionar: (a_estado: EstadoViaje, causa?: string) => Promise<void>;
  /** Cierra el servicio con un motivo contractual e invalida la lectura. */
  readonly cerrarServicio: (motivo: MotivoCierre) => Promise<void>;
  /** Fija el ETA estimado manual. Invalida la lectura. */
  readonly fijarEta: (eta_estimado: string) => Promise<void>;
  /** Completa/edita la fecha/hora del servicio (E8-T9). */
  readonly completarFechaHora: (fecha_hora_servicio: string) => Promise<void>;
  /** Unidades disponibles en el roster cuando el formulario está habilitado. */
  readonly unidades: Unidad[];
  /** true mientras carga el roster. */
  readonly cargandoUnidades: boolean;
  /** Error al cargar el roster, o null si no hubo. */
  readonly errorUnidades: Error | null;
  /** Reintenta la lectura del roster. */
  readonly reintentarUnidades: () => void;
  /** true mientras la asignación atómica está en curso. */
  readonly asignandoEscolta: boolean;
  /** Error de la última asignación, o null si no hubo. */
  readonly errorAsignacion: Error | null;
  /** Reserva las unidades seleccionadas e invalida detalle y roster. */
  readonly asignarEscolta: (unidades_ids: string[]) => Promise<void>;
  /** Catálogo de clientes si ya está en caché; vacío si no (no se pide desde el detalle). */
  readonly clientes: readonly Cliente[];
}

export function useDetalleViaje(
  id: string,
  options: UseDetalleViajeOptions = {},
): DetalleViajeHook {
  const { habilitarRoster = false } = options;
  const { sesion } = useSession();
  const accessToken = sesion?.accessToken ?? '';
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['viaje', id],
    queryFn: async () => {
      try {
        const detalle = await obtenerDetalle(id, accessToken);
        resetRefreshFailures(queryClient, id);
        return detalle;
      } catch (fetchError) {
        // Solo los fallos genéricos (p. ej. 500 o red) cuentan para el aviso de dato
        // desactualizado; 401/403/404 tienen su propia pantalla.
        if (
          !esSesionInvalida(fetchError) &&
          !esProhibido(fetchError) &&
          !esNoEncontrado(fetchError)
        ) {
          recordRefreshFailure(queryClient, id);
        }
        throw fetchError;
      }
    },
    retry: false,
    // La condición SIN_SENAL se abre y se cierra en el servidor: el detalle se
    // refresca solo mientras el viaje está en curso (E2-T14).
    // Si un refresco pierde la sesión o el acceso (401/403/404), TanStack conserva los
    // datos previos y el estado seguiría "en curso": se detiene el intervalo (R2.7, R4.3).
    refetchInterval: (queryState) => {
      const error = queryState.state.error;
      if (esSesionInvalida(error) || esProhibido(error) || esNoEncontrado(error)) return false;
      return detailRefreshInterval(queryState.state.data?.viaje.estado);
    },
    // Con la pestaña oculta no se consulta; al volver, TanStack Query reanuda.
    refetchIntervalInBackground: false,
  });

  const rosterQuery = useQuery({
    queryKey: ['unidades'],
    // Todas las páginas: `operacion` corta en 50 y la escolta puede estar más allá.
    queryFn: () => listarTodasUnidades(accessToken),
    enabled: habilitarRoster,
    retry: false,
  });

  // Nombres de cliente solo si el catálogo ya está en caché (lo carga el alta de viaje).
  // `enabled: false`: el detalle no pide `/clientes`; sin caché se muestra el id.
  const clientesQuery = useQuery({
    queryKey: ['clientes'],
    queryFn: () => listarTodosClientes(accessToken),
    enabled: false,
  });

  // Si un refresco pierde la sesión o el acceso (401/403/404), TanStack conserva los datos
  // previos; no se entregan a la presentación para no mostrar estado ni condiciones viejos
  // (E2-T14, R4). Mismo criterio que detiene el refresco arriba.
  const accesoPerdido =
    esSesionInvalida(query.error) || esProhibido(query.error) || esNoEncontrado(query.error);
  const viajeInterno = accesoPerdido ? null : (query.data?.viaje ?? null);
  const condicionesActivas = accesoPerdido ? [] : (query.data?.condiciones_activas ?? []);
  // Solo la lectura del detalle alimenta el aviso: las transiciones, `fijarEta` y
  // `completarFechaHora` no traen `canal` y solo invalidan la consulta (E2-T15).
  const canal = accesoPerdido ? undefined : query.data?.canal;
  // Un fallo de refresco con datos previos no reemplaza el detalle por el error:
  // la condición puede cambiar en el siguiente ciclo. 401/403/404 se clasifican
  // aparte desde query.error y conservan su pantalla (E2-T14).
  const initialError = query.isError && query.data === undefined ? (query.error as Error) : null;
  // Tras N fallos seguidos con datos previos, se avisa que el detalle puede estar viejo;
  // el primer refresco exitoso lo retira (decisión del Lead, PR #56).
  const desactualizado =
    !accesoPerdido &&
    query.isRefetchError &&
    refreshFailures(queryClient, id) >= STALE_AFTER_FAILURES;
  const errorUnidades = rosterQuery.isError ? (rosterQuery.error as Error) : null;

  const acciones =
    viajeInterno && viajeInterno.estado ? accionesDesde(viajeInterno.estado as EstadoViaje) : [];

  const mutacionTransicion = useMutation({
    mutationFn: async ({ a_estado, causa }: { a_estado: EstadoViaje; causa?: string }) => {
      const entrada = causa ? { a_estado, causa } : { a_estado };
      return transicionar(id, entrada, accessToken);
    },
    onSuccess: () => {
      invalidarViaje(queryClient, id, { emergencias: true });
    },
    onError: (mutationError) => {
      // Un 409 dice que el viaje ya no está donde la pantalla creía: se relee el detalle.
      // BRECHA-CONTRATO (bff.yaml tracer.53): `operacion` responde `conflicto` genérico, no
      // `transicion_no_permitida` (internal/viajes/transicion.go). Defecto del backend ya
      // decidido: al corregirse, se retira esta marca.
      if (mutationError instanceof ApiError && mutationError.status === 409) {
        invalidarViaje(queryClient, id, { emergencias: true });
      }
    },
  });

  const mutacionCierre = useMutation({
    mutationFn: async ({ motivo }: { motivo: MotivoCierre }) =>
      transicionar(id, entradaDeCierre(motivo), accessToken),
    onSuccess: () => {
      invalidarViaje(queryClient, id, { emergencias: true });
    },
    onError: (mutationError) => {
      // Una carrera durante el cierre puede resolver la incidencia entre la
      // lectura y la escritura; refrescar evita mostrar un detalle obsoleto.
      if (mutationError instanceof ApiError && mutationError.status === 409) {
        invalidarViaje(queryClient, id, { emergencias: true });
      }
    },
  });

  const mutacionEta = useMutation({
    mutationFn: async ({ eta_estimado }: { eta_estimado: string }) =>
      fijarEta(id, { eta_estimado: fechaHoraAISO(eta_estimado) }, accessToken),
    onSuccess: () => {
      invalidarViaje(queryClient, id);
    },
  });

  const mutacionFechaHora = useMutation({
    mutationFn: async ({ fecha_hora_servicio }: { fecha_hora_servicio: string }) =>
      completarFechaHora(
        id,
        { fecha_hora_servicio: fechaHoraAISO(fecha_hora_servicio) },
        accessToken,
      ),
    onSuccess: () => {
      invalidarViaje(queryClient, id);
    },
  });

  const mutacionAsignacion = useMutation({
    mutationFn: async ({ unidades_ids }: { unidades_ids: string[] }) => {
      if (unidades_ids.length === 0) {
        throw new Error('Selecciona al menos una unidad para asignar.');
      }
      return asignarEscolta(id, { unidades_ids }, accessToken);
    },
    onSuccess: () => {
      invalidarViaje(queryClient, id, { unidades: true });
    },
    onError: (mutationError) => {
      // Un 409 (viaje o escolta cambiaron) o un 400 (unidad que ya no existe, viaje sin
      // fecha) exige que ambos datos vuelvan a reflejar el servidor.
      if (
        mutationError instanceof ApiError &&
        (mutationError.kind === 'conflicto' || mutationError.kind === 'invalido')
      ) {
        invalidarViaje(queryClient, id, { unidades: true });
      }
    },
  });

  const transicionarHandler = useCallback(
    async (a_estado: EstadoViaje, causa?: string) => {
      await mutacionTransicion.mutateAsync({ a_estado, ...(causa && { causa }) });
    },
    [mutacionTransicion],
  );

  const cerrarServicioHandler = useCallback(
    async (motivo: MotivoCierre) => {
      await mutacionCierre.mutateAsync({ motivo });
    },
    [mutacionCierre],
  );

  const fijarEtaHandler = useCallback(
    async (eta_estimado: string) => {
      await mutacionEta.mutateAsync({ eta_estimado });
    },
    [mutacionEta],
  );

  const completarFechaHoraHandler = useCallback(
    async (fecha_hora_servicio: string) => {
      await mutacionFechaHora.mutateAsync({ fecha_hora_servicio });
    },
    [mutacionFechaHora],
  );

  const asignarEscoltaHandler = useCallback(
    async (unidades_ids: string[]) => {
      await mutacionAsignacion.mutateAsync({ unidades_ids });
    },
    [mutacionAsignacion],
  );

  const esNoAutorizado = [query.error, rosterQuery.error, mutacionAsignacion.error].some(
    esSesionInvalida,
  );
  // Solo el detalle bloquea la vista; el roster y la asignación avisan en su formulario.
  const esProhibidoDetalle = esProhibido(query.error);

  return {
    viaje: viajeInterno,
    condicionesActivas,
    canal,
    acciones,
    cargando: query.isPending,
    error: initialError,
    desactualizado,
    esNoAutorizado,
    esProhibido: esProhibidoDetalle,
    esNoEncontrado: esNoEncontrado(query.error),
    reintentar: () => void query.refetch(),
    transicionar: transicionarHandler,
    cerrarServicio: cerrarServicioHandler,
    fijarEta: fijarEtaHandler,
    completarFechaHora: completarFechaHoraHandler,
    unidades: rosterQuery.data ?? [],
    cargandoUnidades: habilitarRoster && rosterQuery.isPending,
    errorUnidades,
    reintentarUnidades: () => void rosterQuery.refetch(),
    asignandoEscolta: mutacionAsignacion.isPending,
    errorAsignacion: mutacionAsignacion.error as Error | null,
    asignarEscolta: asignarEscoltaHandler,
    clientes: clientesQuery.data ?? [],
  };
}
