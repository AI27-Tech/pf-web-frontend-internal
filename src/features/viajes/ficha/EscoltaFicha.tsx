/*
 * Escolta del viaje en la ficha técnica: la asignación vigente (`obtenerAsignacion`,
 * tracer.39), en solo lectura.
 */

import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  DescriptionList,
  Divider,
  Inline,
  Section,
  Stack,
} from '@ai27-tech/ui';

import { esProhibido } from '@/lib/api/errors';
import type { Unidad } from '@/lib/contracts/unidades';

import { etiquetaTipoUnidad } from '../etiquetas';
import { custodiosLegibles, vehiculoLegible } from '../unidadLegible';

export interface EscoltaFichaProps {
  readonly unidades: Unidad[];
  readonly cargando: boolean;
  readonly error: Error | null;
  readonly onReintentar: () => void;
}

export function EscoltaFicha({ unidades, cargando, error, onReintentar }: EscoltaFichaProps) {
  return (
    <Card>
      <CardBody>
        <Section title="Escolta (derivada de la asignación)">
          {cargando ? (
            <p
              className="ui-text-body-sm"
              style={{ margin: 0, color: 'var(--ui-color-text-muted)' }}
            >
              Cargando la escolta...
            </p>
          ) : esProhibido(error) ? (
            // Un 403 no se arregla reintentando (T2.1).
            <Alert variant="danger">No tienes permiso para ver la escolta de este viaje.</Alert>
          ) : error ? (
            // BloqueError fija la etiqueta "Reintentar"; esta prueba exige "Reintentar escolta".
            <Alert variant="danger">
              <Stack gap={2} align="start">
                <span>No se pudo cargar la escolta.</span>
                <Button variant="secondary" type="button" onClick={onReintentar}>
                  Reintentar escolta
                </Button>
              </Stack>
            </Alert>
          ) : unidades.length === 0 ? (
            <p
              className="ui-text-body-sm"
              style={{ margin: 0, color: 'var(--ui-color-text-muted)' }}
            >
              Este viaje no tiene escolta asignada.
            </p>
          ) : (
            <Stack gap={3}>
              {unidades.map((unidad, indice) => (
                <Stack key={unidad.id} gap={2}>
                  {indice > 0 && <Divider />}
                  <Inline gap={2} align="center">
                    <span className="ui-text-label-md" style={{ color: 'var(--ui-color-text)' }}>
                      Unidad {unidad.id}
                    </span>
                    <Badge variant="escort" size="sm">
                      {etiquetaTipoUnidad(unidad.tipo)}
                    </Badge>
                  </Inline>
                  <DescriptionList
                    columns={2}
                    items={[
                      { label: 'Vehículo', value: vehiculoLegible(unidad) },
                      { label: 'Custodios', value: custodiosLegibles(unidad) },
                    ]}
                  />
                </Stack>
              ))}
            </Stack>
          )}
          <p
            className="ui-text-body-xs"
            style={{ margin: 'var(--ui-space-2) 0 0', color: 'var(--ui-color-text-muted)' }}
          >
            La escolta se deriva de la asignación; no se recapturan custodios ni patrullas.
          </p>
        </Section>
      </CardBody>
    </Card>
  );
}
