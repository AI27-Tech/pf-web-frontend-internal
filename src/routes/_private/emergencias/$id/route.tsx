/*
 * Layout de la ruta de la emergencia (E8-T18).
 *
 * `/emergencias/$id` es ruta padre de sus vistas: detalle y bitácora. El cascarón
 * `EmergenciaShell` dibuja el encabezado y las pestañas, y el `Outlet` lleva el
 * contenido de cada sección. Cambiar de pestaña no vuelve a cargar el caso.
 */
import { createFileRoute, Outlet, useLocation } from '@tanstack/react-router';
import { RequiereCapacidad } from '@/components/permisos/RequiereCapacidad';
import { EmergenciaShell } from '@/features/emergencias/EmergenciaShell';
import type { SeccionEmergencia } from '@/features/emergencias/NavegacionEmergencia';

export const Route = createFileRoute('/_private/emergencias/$id')({
  component: EmergenciaLayout,
});

function seccionDeRuta(pathname: string): SeccionEmergencia {
  return pathname.endsWith('/bitacora') ? 'bitacora' : 'detalle';
}

function EmergenciaLayout() {
  const { id } = Route.useParams();
  const { pathname } = useLocation();
  return (
    <RequiereCapacidad capacidad="emergencia.bandeja">
      {/* `key={id}`: al cambiar de caso se remonta el cascarón y no queda el caso anterior. */}
      <EmergenciaShell key={id} id={id} seccion={seccionDeRuta(pathname)}>
        <Outlet />
      </EmergenciaShell>
    </RequiereCapacidad>
  );
}
