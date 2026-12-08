/*
 * Bandeja de Emergencias de Reacción (E8-T18).
 * Lista los casos activos. Cada fila lleva al detalle en `/emergencias/$id`.
 */
import { createFileRoute } from '@tanstack/react-router';
import { RequiereCapacidad } from '@/components/permisos/RequiereCapacidad';
import { BandejaEmergencias } from '@/features/emergencias/BandejaEmergencias';

export const Route = createFileRoute('/_private/emergencias/')({
  component: BandejaEmergenciasRoute,
});

function BandejaEmergenciasRoute() {
  // Bandeja solo para Reacción, supervisor y coordinador; al resto el bff le responde 403.
  return (
    <RequiereCapacidad capacidad="emergencia.bandeja">
      <BandejaEmergencias />
    </RequiereCapacidad>
  );
}
