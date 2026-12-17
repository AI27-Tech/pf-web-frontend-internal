import { EmptyState, SkeletonText } from '@ai27-tech/ui';
import { Truck, UsersRound } from 'lucide-react';
import { BloqueError } from '@/components/feedback/BloqueError';
import type { useMiAlcance } from '@/features/viajes/useMiAlcance';

/**
 * Vacío del reporte: «sin clientes asignados» (alcance sin clientes) es distinto de «sin viajes»
 * (DEC-149 #24). El alcance solo se lee para los roles con `alcance.leerPropio`.
 */
export function MensajeVacio({ alcance }: { readonly alcance: ReturnType<typeof useMiAlcance> }) {
  if (alcance.isFetching) {
    return (
      <div role="status" aria-label="Revisando tus clientes asignados">
        <SkeletonText lines={2} />
      </div>
    );
  }
  // Una falla al leer el alcance no se presenta como «sin viajes» (revisión del PR #60).
  if (alcance.isError) {
    return (
      <BloqueError
        mensaje="No se pudo revisar tus clientes asignados."
        onReintentar={() => void alcance.refetch()}
      />
    );
  }
  if (alcance.data && alcance.data.clientes_efectivos_ids.length === 0) {
    return (
      <EmptyState
        size="sm"
        icon={<UsersRound size={20} aria-hidden="true" />}
        title="Sin clientes asignados"
        description="Todavía no tienes clientes en tu alcance. Pide que te los asignen."
      />
    );
  }
  return (
    <EmptyState
      size="sm"
      icon={<Truck size={20} aria-hidden="true" />}
      title="Sin viajes para mostrar."
      description="No hay viajes en curso."
    />
  );
}
