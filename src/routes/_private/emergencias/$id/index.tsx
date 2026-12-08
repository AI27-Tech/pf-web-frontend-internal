/* Sección «Detalle» de la emergencia (E8-T18). */
import { createFileRoute } from '@tanstack/react-router';
import { ResumenEmergencia } from '@/features/emergencias/ResumenEmergencia';

export const Route = createFileRoute('/_private/emergencias/$id/')({
  component: ResumenEmergencia,
});
