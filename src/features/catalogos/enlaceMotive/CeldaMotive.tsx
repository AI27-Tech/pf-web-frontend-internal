/*
 * Celda «Motive» de la tabla de vehículos: muestra si el vehículo tiene enlace. Con enlace, el
 * estado y el `vehicle_id` se pueden pulsar para abrir el modal donde se cambia o se quita. Enlazar
 * un vehículo sin enlace se hace desde la columna «Acciones» (`AccionMotive`). Un vehículo inactivo
 * no se puede enlazar.
 */
import { Badge, Button, Skeleton } from '@ai27-tech/ui';
import type { Vehiculo } from '@/lib/contracts/catalogos';
import type { EnlaceMotive } from '@/lib/contracts/enlacesMotive';
import { etiquetaVehiculo } from '../mensajes';
import { EstadoEnlace } from './EstadoEnlace';

export interface CeldaMotiveProps {
  readonly vehiculo: Vehiculo;
  /** Enlace vigente del vehículo, si lo tiene. */
  readonly enlace: EnlaceMotive | undefined;
  /** Los enlaces vigentes aún no llegan. */
  readonly cargando: boolean;
  readonly onAbrir: (vehiculo: Vehiculo) => void;
}

export function CeldaMotive({ vehiculo, enlace, cargando, onAbrir }: CeldaMotiveProps) {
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
    <Button
      size="sm"
      variant="ghost"
      aria-label={`Vehículo en Motive de ${etiquetaVehiculo(vehiculo)}`}
      startIcon={<EstadoEnlace enlazado />}
      onClick={() => onAbrir(vehiculo)}
    >
      {enlace.vehicle_id}
    </Button>
  );
}
