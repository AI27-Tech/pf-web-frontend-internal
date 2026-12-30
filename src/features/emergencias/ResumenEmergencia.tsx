import type { ReactNode } from 'react';
import { Clock, Route, Siren } from 'lucide-react';
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  DescriptionList,
  Divider,
  EmptyState,
  Grid,
  Stack,
  Stat,
} from '@ai27-tech/ui';
import { badgeDeEstado } from '@/features/monitoreo/dashboard/estadoBadge';
import { nombreEstado } from '@/features/viajes/detalle/seguimiento';
import type { UnidadEscoltaEmergencia } from '@/lib/contracts/emergencias';
import { formatearFechaHora, formatearRelativo } from '@/lib/fechas';
import { useCasoActual } from './CasoEmergenciaContexto';
import { TelefonoCustodio } from './TelefonoCustodio';
import { etiquetaTipoServicio } from '@/features/viajes/crear/tipoServicio';
import { etiquetaTipoUnidad } from '@/features/viajes/etiquetas';

function TituloTarjeta({ children }: { children: string }) {
  return (
    <p className="ui-text-body-sm" style={{ color: 'var(--ui-color-text)', margin: 0 }}>
      {children}
    </p>
  );
}

/** Par etiqueta y valor en texto, como en la ruta del detalle de viajes. */
function DatoRuta({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div>
      <p className="ui-text-body-xs" style={{ color: 'var(--ui-color-text-muted)', margin: 0 }}>
        {etiqueta}
      </p>
      <div className="ui-text-body-sm" style={{ color: 'var(--ui-color-text)' }}>
        {children}
      </div>
    </div>
  );
}

/**
 * Sección «Detalle»: situación del caso, datos del servicio, ruta y escolta. Sigue la
 * composición del detalle del viaje. No muestra ubicación, `viaje_id`, `cliente_id`,
 * `actor_real` ni enlaces al viaje (Req 3.4, 4.4).
 */
export function ResumenEmergencia() {
  const { detalle } = useCasoActual();
  const caso = detalle.caso;
  const viaje = detalle.viaje;
  const descriptor = badgeDeEstado(viaje.estado);

  return (
    <Stack gap={4}>
      <Grid gap={4} minItemWidth="12rem">
        <Stat
          label="Estado del viaje"
          value={
            <Badge
              variant={descriptor.variant}
              appearance={descriptor.appearance}
              dot={descriptor.dot}
              pulse={descriptor.pulse}
            >
              {nombreEstado(viaje.estado)}
            </Badge>
          }
          icon={<Route size={18} aria-hidden="true" />}
        />
        <Stat
          label="Activada"
          value={formatearRelativo(caso.activada_en)}
          helpText={formatearFechaHora(caso.activada_en)}
          icon={<Siren size={18} aria-hidden="true" />}
        />
        <Stat
          label="ETA estimado"
          value={viaje.eta_estimado ? formatearFechaHora(viaje.eta_estimado) : 'Sin ETA'}
          icon={<Clock size={18} aria-hidden="true" />}
        />
      </Grid>
      <Grid minItemWidth="22rem" gap={4}>
        <Stack gap={4}>
          <Card>
            <CardHeader>
              <TituloTarjeta>Datos del servicio</TituloTarjeta>
            </CardHeader>
            <CardBody>
              <DescriptionList
                aria-label="Datos del servicio"
                columns={2}
                items={[
                  { label: 'Cliente', value: viaje.cliente_nombre },
                  { label: 'Tipo de servicio', value: etiquetaTipoServicio(viaje.tipo_servicio) },
                  {
                    label: 'Fecha y hora del servicio',
                    value: viaje.fecha_hora_servicio
                      ? formatearFechaHora(viaje.fecha_hora_servicio)
                      : null,
                  },
                ]}
              />
            </CardBody>
          </Card>
          <Card>
            <CardHeader>
              <TituloTarjeta>Ruta</TituloTarjeta>
            </CardHeader>
            <CardBody>
              <Stack gap={3}>
                <DatoRuta etiqueta="Origen">{viaje.origen}</DatoRuta>
                {viaje.destinos.length === 0 && <p className="ui-text-body-sm">Sin destinos.</p>}
                {viaje.destinos.map((destino, indice) => (
                  <DatoRuta key={indice} etiqueta={`Parada ${indice + 1}`}>
                    <p style={{ margin: 0 }}>{destino.nombre}</p>
                    <p
                      className="ui-text-body-xs"
                      style={{ color: 'var(--ui-color-text-muted)', margin: 0 }}
                    >
                      {destino.fecha_cita
                        ? `Cita ${formatearFechaHora(destino.fecha_cita)}`
                        : 'Sin fecha de cita'}
                      {' · '}
                      {destino.arribo ? 'Arribó' : 'Sin arribo'}
                    </p>
                  </DatoRuta>
                ))}
              </Stack>
            </CardBody>
          </Card>
        </Stack>
        <Card>
          <CardHeader>
            <TituloTarjeta>Escolta</TituloTarjeta>
          </CardHeader>
          <CardBody>
            {viaje.escolta.length === 0 ? (
              <EmptyState size="sm" title="El viaje aún no tiene escolta asignada." />
            ) : (
              <Stack gap={3}>
                {viaje.escolta.map((unidad, indice) => (
                  <Stack gap={3} key={indice}>
                    {indice > 0 && <Divider />}
                    <EscoltaUnidad unidad={unidad} />
                  </Stack>
                ))}
              </Stack>
            )}
          </CardBody>
        </Card>
      </Grid>
    </Stack>
  );
}

function EscoltaUnidad({ unidad }: { unidad: UnidadEscoltaEmergencia }) {
  const identificacion = [
    unidad.economico && `Económico ${unidad.economico}`,
    unidad.placas && `Placas ${unidad.placas}`,
  ].filter(Boolean);

  return (
    <Stack gap={2}>
      <div>
        <p className="ui-text-body-sm" style={{ color: 'var(--ui-color-text)', margin: 0 }}>
          <strong>{etiquetaTipoUnidad(unidad.tipo)}</strong>
        </p>
        {identificacion.length > 0 && (
          <p className="ui-text-body-xs" style={{ color: 'var(--ui-color-text-muted)', margin: 0 }}>
            {identificacion.join(' · ')}
          </p>
        )}
      </div>
      {unidad.custodios.length === 0 ? (
        <p className="ui-text-body-sm" style={{ margin: 0 }}>
          Sin custodios registrados.
        </p>
      ) : (
        <DescriptionList
          aria-label={`Custodios de ${etiquetaTipoUnidad(unidad.tipo)}`}
          columns={1}
          orientation="horizontal"
          items={unidad.custodios.map((custodio) => ({
            label: custodio.nombre,
            value: custodio.telefono ? (
              <TelefonoCustodio nombre={custodio.nombre} telefono={custodio.telefono} />
            ) : (
              'Sin teléfono registrado'
            ),
          }))}
        />
      )}
    </Stack>
  );
}
