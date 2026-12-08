/*
 * Panel del Jefe Operativo (E8-T20). Hoy muestra las solicitudes pagadas por aprobar; el resto
 * de sus secciones se agrega cuando existan, sin anunciarlas antes en pantalla.
 *
 * Usa SOLO estilos de @ai27-tech/ui.
 */

import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { Section, Stack } from '@ai27-tech/ui';
import { RequiereCapacidad } from '@/components/permisos/RequiereCapacidad';
import { BandejaSolicitudes } from '@/features/solicitudes/BandejaSolicitudes';

export const Route = createFileRoute('/_private/jefe-operativo/panel')({
  component: JefeOperativoPanelRoute,
});

function JefeOperativoPanelRoute() {
  return (
    <RequiereCapacidad capacidad="panel.jefeOperativo">
      <JefeOperativoPanelPage />
    </RequiereCapacidad>
  );
}

function JefeOperativoPanelPage() {
  const navigate = useNavigate();
  return (
    <Stack gap={4}>
      <h1
        className="ui-text-headline-lg"
        style={{
          margin: 0,
          color: 'var(--ui-color-text)',
        }}
      >
        Pendientes
      </h1>
      <Section
        title="Solicitudes por aprobar"
        description="Solicitudes pagadas que esperan tu decisión."
      >
        <BandejaSolicitudes
          onAbrir={(id) =>
            void navigate({
              to: '/solicitudes',
              search: { id, vista: undefined, conversacion: undefined },
            })
          }
        />
      </Section>
    </Stack>
  );
}
