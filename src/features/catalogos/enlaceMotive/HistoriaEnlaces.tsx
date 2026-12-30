/*
 * Historia de enlaces cerrados de un vehículo, solo lectura (R3.3, R3.4). Conserva el orden que
 * entrega el `bff` (de la más reciente a la más antigua) y traduce `causa_cierre`.
 */
import { EmptyState, Timeline } from '@ai27-tech/ui';
import type { TimelineItemData } from '@ai27-tech/ui';
import type { EnlaceMotive } from '@/lib/contracts/enlacesMotive';
import { formatearFechaHora } from '@/lib/fechas';
import { textoCausaCierre } from './mensajes';

function aElemento(enlace: EnlaceMotive): TimelineItemData {
  return {
    id: enlace.id,
    title: enlace.vehicle_id,
    description: textoCausaCierre(enlace.causa_cierre),
    timestamp: `${formatearFechaHora(enlace.vigente_desde)} → ${formatearFechaHora(enlace.vigente_hasta)}`,
    status: 'completed',
  };
}

export function HistoriaEnlaces({ historia }: { readonly historia: readonly EnlaceMotive[] }) {
  if (historia.length === 0) {
    return (
      <EmptyState
        size="sm"
        title="Sin enlaces anteriores"
        description="Este vehículo no ha tenido otro vehículo de Motive enlazado."
      />
    );
  }
  return <Timeline aria-label="Historia de enlaces" items={historia.map(aElemento)} />;
}
