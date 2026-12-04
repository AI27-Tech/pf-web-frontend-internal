import { Badge, EmptyState, Grid } from '@ai27-tech/ui';
import type { EmergenciaViaje, EstadoEmergencia } from '@/lib/contracts/emergencias';
import { formatearFechaHora } from '@/lib/fechas';

const ETIQUETA_ESTADO: Record<EstadoEmergencia, string> = {
  abierta: 'Abierta',
  en_atencion: 'En atención',
  resuelta: 'Resuelta',
  cerrada: 'Cerrada',
};

/**
 * Selector de casos del viaje. Muestra fecha y hora de activación y estado, sin notas
 * ni personal. Los casos `cerrada` ya vienen filtrados por el hook.
 */
export function SelectorCaso({
  casos,
  seleccionado,
  onSelect,
}: {
  casos: EmergenciaViaje[];
  seleccionado?: string | undefined;
  onSelect: (id: string) => void;
}) {
  if (casos.length === 0)
    return <EmptyState size="sm" title="No hay emergencias activas en este viaje." />;
  return (
    <Grid gap={2} role="radiogroup" aria-label="Emergencias del viaje">
      {casos.map((caso) => (
        <button
          key={caso.id}
          type="button"
          aria-pressed={seleccionado === caso.id}
          onClick={() => onSelect(caso.id)}
          style={{
            textAlign: 'left',
            padding: 'var(--ui-space-2)',
            border: '1px solid var(--ui-color-border)',
            background: seleccionado === caso.id ? 'var(--ui-color-surface-raised)' : 'transparent',
          }}
        >
          <Badge variant="neutral">{ETIQUETA_ESTADO[caso.estado]}</Badge>{' '}
          <small>Activada {formatearFechaHora(caso.activada_en)}</small>
        </button>
      ))}
    </Grid>
  );
}
