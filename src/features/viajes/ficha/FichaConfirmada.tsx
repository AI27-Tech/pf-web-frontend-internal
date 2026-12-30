/* Ficha técnica confirmada en solo lectura: tracto, contenedores y GPS. */

import {
  Badge,
  Button,
  CardBody,
  DescriptionList,
  Inline,
  Section,
  Stack,
  Table,
} from '@ai27-tech/ui';
import type { Column } from '@ai27-tech/ui';

import type { DispositivoGps, FichaTecnica } from '@/lib/contracts/fichaTecnica';

import { textoSecundario } from './textoSecundario';

type ContenedorFicha = NonNullable<FichaTecnica['contenedores']>[number];

const VACIO = '—';

const COLUMNAS_CONTENEDORES: Column<ContenedorFicha>[] = [
  { key: 'economico', header: 'Económico', cell: (c) => c.economico || VACIO },
  { key: 'placas', header: 'Placas', cell: (c) => c.placas || VACIO },
  { key: 'sello', header: 'Sello', cell: (c) => c.sello || VACIO },
  { key: 'color', header: 'Color', cell: (c) => c.color || VACIO },
];

export function FichaConfirmada({
  ficha,
  gps,
}: {
  readonly ficha: FichaTecnica;
  readonly gps: DispositivoGps[];
}) {
  const tracto = ficha.tracto ?? {};
  const tieneTracto = Object.values(tracto).some((valor) => String(valor ?? '').trim().length > 0);
  const contenedores = ficha.contenedores ?? [];
  const gpsIds = ficha.gps_ids ?? [];
  // El catálogo solo trae dispositivos activos: si un id ya no está, se muestra el id.
  const identificadores = new Map(gps.map((d) => [d.id, d.identificador]));

  return (
    <CardBody>
      <Stack gap={4}>
        <Section title="Tracto">
          {tieneTracto ? (
            <DescriptionList
              columns={3}
              items={[
                { label: 'Placas', value: tracto.placas },
                { label: 'Económico', value: tracto.economico },
                { label: 'Marca', value: tracto.marca },
                { label: 'Modelo', value: tracto.modelo },
                { label: 'Color', value: tracto.color },
              ]}
            />
          ) : (
            textoSecundario('Sin tracto informado.')
          )}
        </Section>

        <Section title={`Contenedores (${contenedores.length})`}>
          {contenedores.length > 0 ? (
            <Table<ContenedorFicha>
              columns={COLUMNAS_CONTENEDORES}
              data={contenedores}
              rowKey={(_, indice) => `contenedor-${indice}`}
              aria-label="Contenedores de la ficha"
              density="compact"
            />
          ) : (
            textoSecundario('Sin contenedores.')
          )}
        </Section>

        <Section title={`GPS registrados (${gpsIds.length})`}>
          {gpsIds.length > 0 ? (
            <Inline gap={2} wrap>
              {gpsIds.map((gpsId) => (
                <Badge key={gpsId} variant="neutral">
                  {identificadores.get(gpsId) ?? gpsId}
                </Badge>
              ))}
            </Inline>
          ) : (
            textoSecundario('Sin GPS registrados.')
          )}
        </Section>

        <p className="ui-text-body-xs" style={{ margin: 0, color: 'var(--ui-color-text-muted)' }}>
          La escolta y el histórico operativo se consultan en sus superficies correspondientes.
        </p>
      </Stack>
    </CardBody>
  );
}

/** Sin ficha. Sin `onCapturar` (rol de solo lectura) no se ofrece el botón. */
export function EstadoFichaVacia({
  onCapturar,
}: {
  readonly onCapturar: (() => void) | undefined;
}) {
  // Un viaje sin captura llega como ficha vacía (200); el 404 es "viaje no encontrado".
  return (
    <CardBody>
      <Stack gap={3} align="start">
        <p className="ui-text-body-sm" style={{ margin: 0, color: 'var(--ui-color-text-muted)' }}>
          La ficha no tiene datos capturados.
        </p>
        {onCapturar && (
          <Button variant="primary" type="button" onClick={onCapturar}>
            Capturar ficha
          </Button>
        )}
      </Stack>
    </CardBody>
  );
}
