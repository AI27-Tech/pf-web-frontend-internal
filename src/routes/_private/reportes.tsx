/*
 * Reportes — E6
 * Stub temporal: la pestaña debe aterrizar en una pantalla real, no en Not Found.
 * La entrada del menú no enlaza aquí mientras los reportes estén en construcción
 * (`noDisponible` en navigationConfig.ts); esta pantalla solo se alcanza por URL.
 */

import { EmptyState, PageHeader, Stack } from '@ai27-tech/ui';
import { createFileRoute } from '@tanstack/react-router';
import { BarChart3 } from 'lucide-react';

import { TEXTO_REPORTES_NO_DISPONIBLE } from '@/components/layout/navigationConfig';
import { RequiereCapacidad } from '@/components/permisos/RequiereCapacidad';

export const Route = createFileRoute('/_private/reportes')({
  component: ReportesPage,
});

function ReportesPage() {
  return (
    <RequiereCapacidad capacidad="reportes.ver">
      <Stack gap={4}>
        <PageHeader title="Reportes" />
        <EmptyState icon={<BarChart3 />} title={TEXTO_REPORTES_NO_DISPONIBLE} />
      </Stack>
    </RequiereCapacidad>
  );
}
