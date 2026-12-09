/*
 * Celda «Motive» de la tabla de vehículos: solo muestra si el vehículo tiene enlace (y con cuál
 * vehículo de Motive). No es una acción: enlazar, cambiar y quitar se hacen desde el icono de la
 * columna «Acciones» (AccionMotive). Un vehículo inactivo no se puede enlazar.
 */
import { Badge, Inline, Skeleton } from '@ai27-tech/ui';
import type { Vehiculo } from '@/lib/contracts/catalogos';
import type { EnlaceMotive } from '@/lib/contracts/enlacesMotive';
import { EstadoEnlace } from './EstadoEnlace';

export interface CeldaMotiveProps {
  readonly vehiculo: Vehiculo;
  /** Enlace vigente del vehículo, si lo tiene. */
  readonly enlace: EnlaceMotive | undefined;
  /** Los enlaces vigentes aún no llegan. */
  readonly cargando: boolean;
}

export function CeldaMotive({ vehiculo, enlace, cargando }: CeldaMotiveProps) {
  if (vehiculo.estado !== 'activa') {
    return (
      <Badge variant="neutral" appearance="outline">
        No aplica
      </Badge>
    );
  }
  if (cargando) return <Skeleton variant="rect" width={120} height={24} />;
  if (!enlace) return <EstadoEnlace enlazado={false} />;
  return (
    <Inline gap={2} align="center">
      <EstadoEnlace enlazado />
      <span>{enlace.vehicle_id}</span>
    </Inline>
  );
}
