import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/context/SessionContext';
import {
  agregarNotaEmergenciaInterno,
  cerrarEmergencia,
  listarEmergenciasViaje,
} from '@/lib/api/emergencias';
import type { EmergenciaViaje } from '@/lib/contracts/emergencias';
import { CLAVE_EMERGENCIAS, claveEmergenciasViaje } from '../claves';

export interface OpcionesEmergenciasViaje {
  /** Falso para roles sin carril: el bff responde 403 a la lista, así que no se pide. */
  readonly habilitado?: boolean;
}

/** El caso `cerrada` se oculta: no admite notas ni cierre (Req 3.8, 14). */
const sinCerradas = (casos: EmergenciaViaje[]) => casos.filter((c) => c.estado !== 'cerrada');

const SIN_CASOS: EmergenciaViaje[] = [];

/**
 * Casos de emergencia de un viaje para el monitoreo: lista, nota y cierre.
 * Agregar una nota o cerrar un caso invalida las consultas de emergencias (listas por viaje y
 * bandeja de Reacción).
 */
export function useEmergenciasViaje(viajeId: string, opciones: OpcionesEmergenciasViaje = {}) {
  const { habilitado = true } = opciones;
  const { sesion } = useSession();
  const token = sesion?.accessToken ?? '';
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: claveEmergenciasViaje(viajeId),
    enabled: habilitado,
    queryFn: async () => (await listarEmergenciasViaje(viajeId, token)).items,
    select: sinCerradas,
  });

  // `refetch` es estable entre renders. Depender de `query` (objeto nuevo en cada render)
  // cambiaría `recargar` en cada lectura y encadenaría recargas en los efectos que lo usan.
  const { refetch } = query;
  const recargar = useCallback(async () => {
    if (!habilitado) return;
    await refetch();
  }, [habilitado, refetch]);

  const agregarNota = useCallback(
    async (eid: string, cuerpo: string) => {
      await agregarNotaEmergenciaInterno(viajeId, eid, { cuerpo }, token);
      void queryClient.invalidateQueries({ queryKey: CLAVE_EMERGENCIAS });
    },
    [queryClient, token, viajeId],
  );
  const cerrar = useCallback(
    async (eid: string) => {
      await cerrarEmergencia(eid, token);
      void queryClient.invalidateQueries({ queryKey: CLAVE_EMERGENCIAS });
    },
    [queryClient, token],
  );

  return {
    casos: query.data ?? SIN_CASOS,
    cargando: habilitado && query.isPending,
    error: query.error,
    recargar,
    agregarNota,
    cerrar,
  };
}

/** Forma que devuelve el hook; el carril la recibe desde el detalle del viaje. */
export type EmergenciasViaje = ReturnType<typeof useEmergenciasViaje>;
