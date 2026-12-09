/*
 * Selector del vehículo de Motive a enlazar (R4.1, R4.2, R4.6, R5.1). Solo ofrece los vehículos que
 * el `bff` lista como «sin enlazar»: no hay captura manual del `vehicle_id`. Sin opciones, el campo
 * queda deshabilitado y lo explica.
 */
import { useMemo } from 'react';
import { FormField, Select } from '@ai27-tech/ui';
import type { SelectOption } from '@ai27-tech/ui';
import type { VehiculoMotiveSinEnlazar } from '@/lib/contracts/enlacesMotive';
import { etiquetaVehiculoMotive } from './mensajes';

export interface SelectorVehiculoMotiveProps {
  /** Ya ordenada por `number` (`useSinEnlazar`). */
  readonly opciones: readonly VehiculoMotiveSinEnlazar[];
  /** `vehicle_id` elegido; `''` sin elección. */
  readonly value: string;
  readonly onChange: (vehicleId: string) => void;
  /** `vehicle_id` que el vehículo ya tiene enlazado: no se ofrece al cambiar (R5.1). */
  readonly excluir?: string;
  readonly disabled?: boolean;
  readonly error?: string;
}

export function SelectorVehiculoMotive({
  opciones,
  value,
  onChange,
  excluir,
  disabled = false,
  error,
}: SelectorVehiculoMotiveProps) {
  const lista = useMemo<SelectOption[]>(
    () =>
      opciones
        .filter((o) => o.vehicle_id !== excluir)
        .map((o) => ({ value: o.vehicle_id, label: etiquetaVehiculoMotive(o) })),
    [opciones, excluir],
  );
  const vacio = lista.length === 0;
  return (
    <FormField
      label="Vehículo de Motive"
      required
      helpText={vacio ? 'No hay vehículos de Motive pendientes de enlazar.' : undefined}
      error={error}
    >
      <Select
        variant="searchable"
        options={lista}
        value={value}
        placeholder="Elige un vehículo de Motive"
        searchPlaceholder="Buscar por número, identificador o VIN"
        noResultsText="Sin coincidencias"
        disabled={disabled || vacio}
        onChange={(v) => onChange(String(v))}
      />
    </FormField>
  );
}
