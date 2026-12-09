/*
 * Celda «Motive» de la tabla de vehículos: muestra si el vehículo tiene enlace y abre el modal
 * donde se hace la operación (enlazar, cambiar o quitar). Un vehículo inactivo no se puede enlazar.
 */
import { Badge, Button, Inline, Skeleton } from '@ai27-tech/ui';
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
  const nombre = etiquetaVehiculo(vehiculo);
  if (vehiculo.estado !== 'activa') {
    return (
      <Badge variant="neutral" appearance="outline">
        No aplica
      </Badge>
    );
  }
  if (cargando) return <Skeleton variant="rect" width={120} height={24} />;
  return (
    <Inline gap={2} align="center">
      <EstadoEnlace enlazado={enlace !== undefined} />
      {enlace && <span>{enlace.vehicle_id}</span>}
      <Button
        size="sm"
        variant="outline"
        aria-label={enlace ? `Vehículo en Motive de ${nombre}` : `Enlazar ${nombre} con Motive`}
        onClick={() => onAbrir(vehiculo)}
      >
        {enlace ? 'Gestionar' : 'Enlazar'}
      </Button>
    </Inline>
  );
}
