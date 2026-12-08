import { Clock, Route, Siren } from 'lucide-react';
import {
  Card,
  CardBody,
  CardHeader,
  Grid,
  SkeletonTable,
  SkeletonText,
  Stack,
  Stat,
} from '@ai27-tech/ui';
import type { SeccionEmergencia } from './NavegacionEmergencia';

/**
 * Placeholder de carga con la forma de la sección: las mismas métricas, secciones y
 * tablas que se verán al terminar. Evita el salto de diseño al llegar los datos.
 */
export function EsqueletoEmergencia({ seccion }: { seccion: SeccionEmergencia }) {
  return (
    <div role="status" aria-label="Cargando emergencia">
      {seccion === 'detalle' ? <EsqueletoDetalle /> : <EsqueletoBitacora />}
    </div>
  );
}

function EsqueletoDetalle() {
  return (
    <Stack gap={4}>
      <Grid gap={4} minItemWidth="12rem">
        <Stat label="Estado del viaje" value="" loading icon={<Route size={18} aria-hidden />} />
        <Stat label="Activada" value="" loading icon={<Siren size={18} aria-hidden />} />
        <Stat label="ETA estimado" value="" loading icon={<Clock size={18} aria-hidden />} />
      </Grid>
      <Grid minItemWidth="22rem" gap={4}>
        <Stack gap={4}>
          <Card>
            <CardHeader title="Datos del servicio" />
            <CardBody>
              <SkeletonText lines={2} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Ruta" />
            <CardBody>
              <SkeletonText lines={4} />
            </CardBody>
          </Card>
        </Stack>
        <Card>
          <CardHeader title="Escolta" />
          <CardBody>
            <SkeletonText lines={4} />
          </CardBody>
        </Card>
      </Grid>
    </Stack>
  );
}
function EsqueletoBitacora() {
  return <SkeletonTable rows={4} columns={3} />;
}
