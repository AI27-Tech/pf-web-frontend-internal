/*
 * Acción de la columna «Acciones» para enlazar un vehículo con Motive (o cambiar y quitar su
 * enlace). Es un botón de solo icono, con nombre accesible. Un vehículo inactivo no la ofrece.
 */
import { Link2 } from 'lucide-react';
import { Button } from '@ai27-tech/ui';
import type { Vehiculo } from '@/lib/contracts/catalogos';
import { etiquetaVehiculo } from '../mensajes';

export interface AccionMotiveProps {
  readonly vehiculo: Vehiculo;
  /** El vehículo ya tiene enlace vigente. */
  readonly enlazado: boolean;
  readonly onAbrir: (vehiculo: Vehiculo) => void;
}

export function AccionMotive({ vehiculo, enlazado, onAbrir }: AccionMotiveProps) {
  if (vehiculo.estado !== 'activa') return null;
  const nombre = etiquetaVehiculo(vehiculo);
  const etiqueta = enlazado
    ? `Cambiar o quitar el enlace de ${nombre}`
    : `Enlazar ${nombre} con Motive`;
  return (
    <Button
      size="sm"
      variant="ghost"
      aria-label={etiqueta}
      title={enlazado ? 'Cambiar o quitar enlace con Motive' : 'Enlazar con Motive'}
      startIcon={<Link2 aria-hidden="true" size={16} />}
      onClick={() => onAbrir(vehiculo)}
    />
  );
}
