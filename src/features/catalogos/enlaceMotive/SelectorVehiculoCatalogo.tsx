/*
 * Elección manual de un vehículo del catálogo para enlazarlo con un vehículo de Motive que no trae
 * sugerencias (R7.5, D-5). Ofrece solo vehículos `activa` y sin enlace vigente: es la misma regla
 * que aplica el `bff` a las sugerencias, así se previene el `409` conocido (R8.4).
 */
import { useMemo } from 'react';
import { Select, SkeletonText } from '@ai27-tech/ui';
import type { SelectOption } from '@ai27-tech/ui';
import type { Vehiculo } from '@/lib/contracts/catalogos';
import type { EnlaceMotive } from '@/lib/contracts/enlacesMotive';
import { etiquetaVehiculo } from '../mensajes';
import { vehiculosSinEnlace } from './vehiculosSinEnlace';

export interface SelectorVehiculoCatalogoProps {
  /** `undefined` mientras cargan el catálogo o los enlaces vigentes. */
  readonly vehiculos: readonly Vehiculo[] | undefined;
  readonly enlacesVigentes: readonly EnlaceMotive[] | undefined;
  /** `vehiculo.id` elegido; `''` sin elección. */
  readonly value: string;
  readonly onChange: (vehiculoId: string) => void;
  readonly disabled?: boolean;
  /** Distingue los selectores de varias filas para los lectores de pantalla. */
  readonly etiqueta?: string;
}

export function SelectorVehiculoCatalogo({
  vehiculos,
  enlacesVigentes,
  value,
  onChange,
  disabled = false,
  etiqueta,
}: SelectorVehiculoCatalogoProps) {
  const opciones = useMemo<SelectOption[]>(
    () =>
      vehiculos && enlacesVigentes
        ? vehiculosSinEnlace(vehiculos, enlacesVigentes).map((v) => ({
            value: v.id,
            label: etiquetaVehiculo(v),
          }))
        : [],
    [vehiculos, enlacesVigentes],
  );
  if (!vehiculos || !enlacesVigentes) return <SkeletonText lines={1} />;
  return (
    <div aria-label={etiqueta} role={etiqueta ? 'group' : undefined}>
      <Select
        variant="searchable"
        options={opciones}
        value={value}
        placeholder={opciones.length === 0 ? 'Sin vehículos disponibles' : 'Elegir vehículo'}
        searchPlaceholder="Buscar por económico o placas"
        noResultsText="Sin coincidencias"
        disabled={disabled || opciones.length === 0}
        onChange={(v) => onChange(String(v))}
      />
    </div>
  );
}
