/*
 * Lectura y escritura del enlace de vehículos de Motive (E2-T12, DEC-163).
 *
 * Solo consultan quienes pasan `puedeEnlazarMotive` y tienen sesión (R1.2). Cada mutación invalida
 * las tres claves de D-8 y no toca el caché a mano: lo que se muestra es lo que devuelve el `bff`.
 * Las mutaciones también refrescan cuando fallan, porque un `404` o un `409` suelen indicar que el
 * estado cambió en otra operación (R5.5, R6.5, R8.3).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useSession } from '@/context/SessionContext';
import {
  cambiarEnlace,
  crearEnlace,
  listarEnlacesVigentes,
  listarSinEnlazar,
  obtenerEnlaceVehiculo,
  quitarEnlace,
} from '@/lib/api/enlacesMotive';
import { puedeEnlazarMotive } from '../afordancias';
import { ordenSinEnlazar } from './ordenSinEnlazar';

export const CLAVE_ENLACE_VEHICULO = (vehiculoId: string) =>
  ['catalogos', 'enlace-motive', vehiculoId] as const;
export const CLAVE_SIN_ENLAZAR = ['catalogos', 'motive', 'sin-enlazar'] as const;
export const CLAVE_ENLACES_VIGENTES = ['catalogos', 'motive', 'enlaces'] as const;

function useAcceso() {
  const { sesion, usuario } = useSession();
  const accessToken = sesion?.accessToken ?? '';
  return { accessToken, habilitado: puedeEnlazarMotive(usuario?.rol) && accessToken.length > 0 };
}

/** Enlace vigente e historia de un vehículo. `vehiculoId` vacío o `null` no consulta. */
export function useEnlaceVehiculo(vehiculoId: string | null | undefined) {
  const { accessToken, habilitado } = useAcceso();
  const id = vehiculoId ?? '';
  return useQuery({
    queryKey: CLAVE_ENLACE_VEHICULO(id),
    queryFn: () => obtenerEnlaceVehiculo(id, accessToken),
    retry: false,
    enabled: habilitado && id.length > 0,
  });
}

/**
 * Vehículos de Motive sin enlazar, ya ordenados por `number` con los vacíos al final (R7.2).
 * La lista, el selector y el contador comparten esta misma consulta.
 */
export function useSinEnlazar() {
  const { accessToken, habilitado } = useAcceso();
  const consulta = useQuery({
    queryKey: CLAVE_SIN_ENLAZAR,
    queryFn: () => listarSinEnlazar(accessToken),
    retry: false,
    enabled: habilitado,
  });
  const data = useMemo(
    () => (consulta.data ? ordenSinEnlazar(consulta.data.items) : undefined),
    [consulta.data],
  );
  // `parcial`: se llegó al tope de páginas y hay más pendientes de los cargados (DEC-173 #5).
  return { ...consulta, data, parcial: consulta.data?.parcial ?? false };
}

/** Enlaces vigentes: sirve para saber qué vehículos del catálogo ya tienen enlace. */
export function useEnlacesVigentes() {
  const { accessToken, habilitado } = useAcceso();
  const consulta = useQuery({
    queryKey: CLAVE_ENLACES_VIGENTES,
    queryFn: () => listarEnlacesVigentes(accessToken),
    retry: false,
    enabled: habilitado,
  });
  const data = useMemo(() => consulta.data?.items, [consulta.data]);
  return { ...consulta, data, parcial: consulta.data?.parcial ?? false };
}

function useRefrescoTrasEnlace() {
  const queryClient = useQueryClient();
  return (vehiculoId: string) => {
    void queryClient.invalidateQueries({ queryKey: CLAVE_ENLACE_VEHICULO(vehiculoId) });
    void queryClient.invalidateQueries({ queryKey: CLAVE_SIN_ENLAZAR });
    void queryClient.invalidateQueries({ queryKey: CLAVE_ENLACES_VIGENTES });
  };
}

export interface EntradaEnlace {
  /** `vehiculo.id` del catálogo. */
  readonly vehiculoId: string;
  /** Identificador del vehículo en Motive. */
  readonly vehicleId: string;
}

/** `POST`: solo cuando el vehículo no tiene enlace vigente. */
export function useEnlazar() {
  const { accessToken } = useAcceso();
  const refrescar = useRefrescoTrasEnlace();
  return useMutation({
    mutationFn: ({ vehiculoId, vehicleId }: EntradaEnlace) =>
      crearEnlace(vehiculoId, { vehicle_id: vehicleId }, accessToken),
    retry: false,
    onSettled: (_datos, _error, variables) => refrescar(variables.vehiculoId),
  });
}

/** `PUT`: solo cuando el vehículo ya tiene enlace vigente. */
export function useCambiar() {
  const { accessToken } = useAcceso();
  const refrescar = useRefrescoTrasEnlace();
  return useMutation({
    mutationFn: ({ vehiculoId, vehicleId }: EntradaEnlace) =>
      cambiarEnlace(vehiculoId, { vehicle_id: vehicleId }, accessToken),
    retry: false,
    onSettled: (_datos, _error, variables) => refrescar(variables.vehiculoId),
  });
}

/** `DELETE`: `204` sin cuerpo. */
export function useQuitar() {
  const { accessToken } = useAcceso();
  const refrescar = useRefrescoTrasEnlace();
  return useMutation({
    mutationFn: ({ vehiculoId }: Pick<EntradaEnlace, 'vehiculoId'>) =>
      quitarEnlace(vehiculoId, accessToken),
    retry: false,
    onSettled: (_datos, _error, variables) => refrescar(variables.vehiculoId),
  });
}
