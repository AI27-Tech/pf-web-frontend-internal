/* Hook de datos y mutación única de creación por Operación (E8-T11). */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useSession } from '@/context/SessionContext';
import { listarTodosClientes } from '@/lib/api/clientes';
import { listarTodasUnidades } from '@/lib/api/unidades';
import { CLAVE_LISTADO_VIAJES } from '../claves';
import type { Cliente } from '@/lib/contracts/clientes';

import {
  ejecutarCreacion,
  type DatosCrearViaje,
  type ResultadoCrearViaje,
} from './adaptadorCrearViaje';

export interface CrearViajeHook {
  readonly clientes: Cliente[];
  readonly cargandoClientes: boolean;
  readonly errorClientes: Error | null;
  readonly reintentarClientes: () => void;
  readonly unidades: ReturnType<typeof useRosterData>['unidades'];
  readonly cargandoUnidades: boolean;
  readonly errorUnidades: Error | null;
  readonly reintentarUnidades: () => void;
  readonly enviando: boolean;
  readonly crear: (datos: DatosCrearViaje) => Promise<ResultadoCrearViaje>;
}

function useClientesData(accessToken: string, habilitado: boolean) {
  const query = useQuery({
    queryKey: ['clientes'],
    queryFn: () => listarTodosClientes(accessToken),
    enabled: habilitado && accessToken.length > 0,
    retry: false,
  });

  return {
    clientes: query.data ?? [],
    cargandoClientes: habilitado && query.isPending,
    errorClientes: query.isError ? (query.error as Error) : null,
    reintentarClientes: () => void query.refetch(),
  };
}

function useRosterData(accessToken: string, habilitado: boolean) {
  const query = useQuery({
    queryKey: ['unidades'],
    // Todas las páginas: `operacion` corta en 50 y la escolta puede estar más allá.
    queryFn: () => listarTodasUnidades(accessToken),
    enabled: habilitado && accessToken.length > 0,
    retry: false,
  });

  return {
    unidades: query.data ?? [],
    cargandoUnidades: habilitado && query.isPending,
    errorUnidades: query.isError ? (query.error as Error) : null,
    reintentarUnidades: () => void query.refetch(),
  };
}

export function useCrearViaje(habilitado = true): CrearViajeHook {
  const { sesion } = useSession();
  const accessToken = sesion?.accessToken ?? '';
  const queryClient = useQueryClient();
  const roster = useRosterData(accessToken, habilitado);
  const clientes = useClientesData(accessToken, habilitado);
  const mutation = useMutation({
    mutationFn: (datos: DatosCrearViaje) => ejecutarCreacion(datos, accessToken),
    retry: false,
    // Con éxito o sin él, el viaje pudo crearse (la creación es una secuencia): se relee el listado.
    onSettled: () => void queryClient.invalidateQueries({ queryKey: CLAVE_LISTADO_VIAJES }),
  });

  return {
    ...clientes,
    ...roster,
    enviando: mutation.isPending,
    crear: (datos) => mutation.mutateAsync(datos),
  };
}
