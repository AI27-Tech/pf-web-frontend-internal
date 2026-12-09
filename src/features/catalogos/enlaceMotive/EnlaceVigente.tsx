/*
 * Enlace vigente de un vehículo con Motive (R3.1, R3.2). Sin enlace se muestra «Sin enlazar» en
 * tono neutro: es un estado normal, no una falla, así que no lleva color de alerta.
 */
import { Badge, DescriptionList } from '@ai27-tech/ui';
import type { EnlaceMotive } from '@/lib/contracts/enlacesMotive';
import { formatearFechaHora } from '@/lib/fechas';

export function EnlaceVigente({ vigente }: { readonly vigente: EnlaceMotive | null }) {
  if (vigente === null) {
    return (
      <Badge variant="neutral" appearance="soft">
        Sin enlazar
      </Badge>
    );
  }
  return (
    <DescriptionList
      columns={2}
      items={[
        { label: 'Vehículo de Motive', value: vigente.vehicle_id },
        { label: 'Vigente desde', value: formatearFechaHora(vigente.vigente_desde) },
      ]}
    />
  );
}
