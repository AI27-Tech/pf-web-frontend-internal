/*
 * Celdas de Motive de la tabla de vehículos. Son solo informativas: enlazar, cambiar y quitar se
 * hacen desde el icono de la columna «Acciones» (`AccionMotive`).
 * - `CeldaMotive` (columna «Motive»): estado del enlace. Un vehículo inactivo no se puede enlazar.
 * - `CeldaIdMotive` (columna «ID en Motive»): con qué vehículo de Motive está enlazado.
 */
import { Badge, Skeleton } from '@ai27-tech/ui';
import type { Vehiculo } from '@/lib/contracts/catalogos';
import type { EnlaceMotive } from '@/lib/contracts/enlacesMotive';
import { EstadoEnlace } from './EstadoEnlace';

export interface CeldaMotiveProps {
  readonly vehiculo: Vehiculo;
  /** Enlace vigente del vehículo, si lo tiene. */
  readonly enlace: EnlaceMotive | undefined;
  /** Los enlaces vigentes aún no llegan. */
  readonly cargando: boolean;
  /** La consulta de enlaces vigentes falló: no se sabe si el vehículo tiene enlace. */
  readonly error?: boolean;
}

export function CeldaMotive({ vehiculo, enlace, cargando, error = false }: CeldaMotiveProps) {
  if (vehiculo.estado !== 'activa') {
    return (
      <Badge variant="neutral" appearance="outline">
        No aplica
      </Badge>
    );
  }
  if (cargando) return <Skeleton variant="rect" width={96} height={24} />;
  // Sin la lista de enlaces no se sabe el estado: no se presenta como «Sin enlazar».
  if (error) {
    return (
      <Badge variant="neutral" appearance="outline">
        Sin dato
      </Badge>
    );
  }
  return <EstadoEnlace enlazado={enlace !== undefined} />;
}

export function CeldaIdMotive({ vehiculo, enlace, cargando }: CeldaMotiveProps) {
  if (vehiculo.estado !== 'activa') return <>—</>;
  if (cargando) return <Skeleton variant="text" width={96} />;
  return <>{enlace?.vehicle_id ?? '—'}</>;
}
