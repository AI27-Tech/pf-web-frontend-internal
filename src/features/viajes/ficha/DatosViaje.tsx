/* Datos conocidos del viaje y su ruta, en solo lectura. */

import { Badge, Card, CardBody, DescriptionList, Section, Stack, Timeline } from '@ai27-tech/ui';
import type { TimelineItemData } from '@ai27-tech/ui';

import type { ViajeInterno } from '@/lib/contracts/viajeDetalle';

import { textoSecundario } from './textoSecundario';

/** Origen y paradas en el orden en que llegan. Solo se marca como completada la que ya arribó. */
function puntosDeRuta(viaje: ViajeInterno): TimelineItemData[] {
  const origen: TimelineItemData = {
    id: 'origen',
    title: viaje.origen,
    description: 'Origen',
  };
  const paradas = viaje.destinos.map((destino, indice): TimelineItemData => {
    const envio = destino.numero_envio ? ` · Envío: ${destino.numero_envio}` : '';
    return {
      id: `parada-${indice}`,
      title: destino.nombre,
      description: `Parada ${indice + 1}${envio}`,
      status: destino.arribo === true ? 'completed' : 'upcoming',
      content:
        destino.arribo === true ? (
          <Badge variant="secure" size="sm">
            Arribó
          </Badge>
        ) : undefined,
    };
  });
  return [origen, ...paradas];
}

export function DatosViaje({ viaje }: { readonly viaje: ViajeInterno }) {
  return (
    <Card>
      <CardBody>
        <Stack gap={5}>
          <Section title="Datos conocidos del viaje">
            <DescriptionList
              columns={1}
              items={[{ label: 'Tipo de servicio', value: viaje.tipo_servicio ?? 'No informado' }]}
            />
          </Section>
          <Section title="Ruta">
            <Timeline items={puntosDeRuta(viaje)} aria-label="Ruta del viaje" />
            {viaje.destinos.length === 0 && textoSecundario('No hay destinos informados.')}
          </Section>
        </Stack>
      </CardBody>
    </Card>
  );
}
