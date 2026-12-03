/* Sección «Bitácora» de la emergencia (E8-T18). */
import { createFileRoute } from '@tanstack/react-router';
import { BitacoraEmergencia } from '@/features/emergencias/BitacoraEmergencia';

export const Route = createFileRoute('/_private/emergencias/$id/bitacora')({
  component: BitacoraEmergencia,
});
