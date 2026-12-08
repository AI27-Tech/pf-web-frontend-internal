import { useQuery } from '@tanstack/react-query';
import { useSession } from '@/context/SessionContext';
import { ErrorReportesProhibido, reporteViajes } from '@/lib/api/reportes';
import type { ReporteViajes } from '@/lib/contracts/reportes';

export interface DashboardMonitoreoHook {
  readonly viajes: ReporteViajes | null;
  readonly cargando: boolean;
  readonly vacio: boolean;
  readonly error: Error | null;
  readonly esProhibido: boolean;
  /** Vuelve a pedir la consulta. Lo usa el bloque de error. */
  readonly reintentar: () => void;
}

/**
 * Dashboard de monitoreo (E8-T17, Bloque B). Una sola vista: los viajes en curso, con
 * `reporteViajes?en_curso=true`. Sin sondeo automático.
 */
export function useDashboardMonitoreo(): DashboardMonitoreoHook {
  const { sesion } = useSession();
  const accessToken = sesion?.accessToken ?? '';
  const viajesQuery = useQuery({
    queryKey: ['monitoreo', 'dashboard', 'viajes', { vista: 'en_curso' }],
    queryFn: () => reporteViajes({ vista: 'en_curso' }, accessToken),
    retry: false,
  });
  const error = viajesQuery.error ?? null;
  return {
    viajes: viajesQuery.data ?? null,
    cargando: viajesQuery.isLoading,
    vacio: viajesQuery.isSuccess && viajesQuery.data.total === 0,
    error,
    esProhibido: error instanceof ErrorReportesProhibido,
    reintentar: () => {
      void viajesQuery.refetch();
    },
  };
}
