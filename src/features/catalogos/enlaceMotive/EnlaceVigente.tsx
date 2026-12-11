/*
 * Resumen del enlace de un vehículo con Motive (R3.1, R3.2). Sin enlace se muestra «Sin enlazar» en
 * tono neutro: es un estado normal, no una falla, así que no lleva color de alerta.
 */
import { DescriptionList } from '@ai27-tech/ui';
import type { EnlaceMotive } from '@/lib/contracts/enlacesMotive';
import { formatearFechaHora } from '@/lib/fechas';
import { EstadoEnlace } from './EstadoEnlace';

export function EnlaceVigente({
  vehiculo,
  vigente,
}: {
  /** Texto del vehículo del catálogo («P-101 · ABC-1234»). */
  readonly vehiculo: string;
  readonly vigente: EnlaceMotive | null;
}) {
  return (
    <DescriptionList
      columns={2}
      items={[
        { label: 'Vehículo', value: vehiculo },
        { label: 'Estado en Motive', value: <EstadoEnlace enlazado={vigente !== null} /> },
        { label: 'Vehículo de Motive', value: vigente?.vehicle_id },
        {
          label: 'Vigente desde',
          value: vigente ? formatearFechaHora(vigente.vigente_desde) : undefined,
        },
      ]}
    />
  );
}
