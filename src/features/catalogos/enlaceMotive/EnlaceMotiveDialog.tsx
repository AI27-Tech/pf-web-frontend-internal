/*
 * Modal «Vehículo en Motive» de un vehículo del catálogo (E2-T12, DEC-163, E5-HU-039). Es el único
 * lugar donde se enlaza, cambia o quita: la tabla solo muestra el estado y abre este modal.
 *
 * Según el estado ofrece `Enlazar` (sin enlace y `activa`), `Cambiar` (con enlace y `activa`) y
 * `Quitar enlace` (con enlace). Cambiar y quitar piden confirmación dentro del mismo modal. Los
 * `409` se previenen en la interfaz (R8.4): `POST` solo sin enlace, `PUT` solo con enlace y nada de
 * enlazar un vehículo `inactiva`. Un solo envío por acción; ante un error, la selección se conserva.
 */
import { useMemo, useState } from 'react';
import { Alert, Button, Inline, Modal, Stack, Tab, TabList, TabPanel, Tabs } from '@ai27-tech/ui';
import type { Vehiculo } from '@/lib/contracts/catalogos';
import { etiquetaVehiculo } from '../mensajes';
import { AvisoSinEnlazarParcial } from './AvisoSinEnlazarParcial';
import { EnlaceVigente } from './EnlaceVigente';
import { EsqueletoModalEnlace, EsqueletoSelector } from './EsqueletoEnlace';
import { HistoriaEnlaces } from './HistoriaEnlaces';
import {
  CONFIRMACION_CAMBIAR,
  CONFIRMACION_QUITAR,
  MENSAJE_SIN_ENLACE_VIGENTE,
  NOTA_REFRESCO_MAPA,
  clasificarErrorEnlace,
  mensajeErrorEnlace,
} from './mensajes';
import { SelectorVehiculoMotive } from './SelectorVehiculoMotive';
import {
  useCambiar,
  useEnlazar,
  useEnlaceVehiculo,
  useQuitar,
  useSinEnlazar,
} from './useEnlaceMotive';

type Accion = 'enlazar' | 'cambiar' | 'quitar';

export interface EnlaceMotiveDialogProps {
  /** Vehículo a gestionar; `null` mantiene el modal cerrado. */
  readonly vehiculo: Vehiculo | null;
  readonly onCerrar: () => void;
  readonly onAviso: (texto: string) => void;
}

export function EnlaceMotiveDialog({ vehiculo, onCerrar, onAviso }: EnlaceMotiveDialogProps) {
  return (
    <Modal
      open={vehiculo !== null}
      onClose={onCerrar}
      title={vehiculo ? `Vehículo en Motive · ${etiquetaVehiculo(vehiculo)}` : undefined}
      size="md"
    >
      {vehiculo && (
        <Contenido key={vehiculo.id} vehiculo={vehiculo} onCerrar={onCerrar} onAviso={onAviso} />
      )}
    </Modal>
  );
}

function Contenido({
  vehiculo,
  onCerrar,
  onAviso,
}: {
  readonly vehiculo: Vehiculo;
  readonly onCerrar: () => void;
  readonly onAviso: (texto: string) => void;
}) {
  const enlace = useEnlaceVehiculo(vehiculo.id);
  const sinEnlazar = useSinEnlazar();
  const enlazar = useEnlazar();
  const cambiar = useCambiar();
  const quitar = useQuitar();
  const [pestana, setPestana] = useState('enlace');
  const [eleccion, setEleccion] = useState('');
  const [confirmar, setConfirmar] = useState<'cambiar' | 'quitar' | null>(null);
  const [ultima, setUltima] = useState<Accion | null>(null);

  const enviando = enlazar.isPending || cambiar.isPending || quitar.isPending;
  const falla = enlazar.error ?? cambiar.error ?? quitar.error;
  const activa = vehiculo.estado === 'activa';

  // Vehículos de Motive que el `bff` sugiere para este vehículo (mismo número económico).
  const sugeridos = useMemo(
    () =>
      new Set(
        (sinEnlazar.data ?? [])
          .filter((fila) => fila.sugerencias.some((s) => s.vehiculo_id === vehiculo.id))
          .map((fila) => fila.vehicle_id),
      ),
    [sinEnlazar.data, vehiculo.id],
  );

  const limpiar = () => {
    enlazar.reset();
    cambiar.reset();
    quitar.reset();
  };

  // 404 de cambiar o quitar: ya no hay enlace vigente; el estado real se refrescó solo (R5.5, R6.5).
  const textoFalla = (): string =>
    ultima !== 'enlazar' && clasificarErrorEnlace(falla) === 'noEncontrado'
      ? MENSAJE_SIN_ENLACE_VIGENTE
      : mensajeErrorEnlace(falla);

  const ejecutarEnlazar = () => {
    limpiar();
    setUltima('enlazar');
    enlazar.mutate(
      { vehiculoId: vehiculo.id, vehicleId: eleccion },
      {
        onSuccess: () => {
          setEleccion('');
          onAviso('Vehículo de Motive enlazado.');
        },
      },
    );
  };

  const ejecutarConfirmada = () => {
    const accion = confirmar;
    setConfirmar(null);
    if (accion === null) return;
    limpiar();
    setUltima(accion);
    if (accion === 'cambiar') {
      cambiar.mutate(
        { vehiculoId: vehiculo.id, vehicleId: eleccion },
        {
          onSuccess: () => {
            setEleccion('');
            onAviso('Enlace cambiado.');
          },
        },
      );
    } else {
      quitar.mutate({ vehiculoId: vehiculo.id }, { onSuccess: () => onAviso('Enlace quitado.') });
    }
  };

  if (enlace.isPending) {
    return <EsqueletoModalEnlace />;
  }
  if (enlace.error || !enlace.data) {
    return (
      <Stack gap={3}>
        <Alert variant="danger">{mensajeErrorEnlace(enlace.error)}</Alert>
        <Inline gap={2} justify="end">
          <Button variant="outline" onClick={onCerrar}>
            Cerrar
          </Button>
          <Button onClick={() => void enlace.refetch()}>Reintentar</Button>
        </Inline>
      </Stack>
    );
  }

  const { vigente, historia } = enlace.data;

  return (
    <Stack gap={4}>
      {falla && (
        <Alert variant="danger" role="alert">
          {textoFalla()}
        </Alert>
      )}

      <EnlaceVigente vehiculo={etiquetaVehiculo(vehiculo)} vigente={vigente} />

      <Tabs value={pestana} onChange={setPestana}>
        <TabList>
          <Tab value="enlace">Enlace</Tab>
          <Tab value="historia" badge={historia.length}>
            Historia
          </Tab>
        </TabList>

        <TabPanel value="enlace">
          <Stack gap={3}>
            {!activa && (
              <Alert variant="info">
                Este vehículo está inactivo: no se puede enlazar con un vehículo de Motive.
              </Alert>
            )}

            {activa && confirmar !== null && (
              <Alert
                variant="warning"
                title={confirmar === 'quitar' ? 'Quitar enlace' : 'Cambiar enlace'}
              >
                <Stack gap={3}>
                  {confirmar === 'cambiar' && <strong>Nuevo vehículo de Motive: {eleccion}</strong>}
                  <span>{confirmar === 'quitar' ? CONFIRMACION_QUITAR : CONFIRMACION_CAMBIAR}</span>
                  <Inline gap={2} justify="end">
                    <Button variant="outline" onClick={() => setConfirmar(null)}>
                      Cancelar
                    </Button>
                    <Button
                      variant={confirmar === 'quitar' ? 'danger' : 'primary'}
                      onClick={ejecutarConfirmada}
                    >
                      {confirmar === 'quitar' ? 'Sí, quitar enlace' : 'Sí, cambiar enlace'}
                    </Button>
                  </Inline>
                </Stack>
              </Alert>
            )}

            {activa && confirmar === null && (
              <>
                <AvisoSinEnlazarParcial />
                {vigente === null && sugeridos.size > 0 && (
                  <Alert variant="info">
                    Motive reporta{' '}
                    {sugeridos.size === 1 ? 'un vehículo' : `${sugeridos.size} vehículos`} con el
                    número económico {vehiculo.economico}. Elige el que corresponde: no se enlaza
                    nada sin tu confirmación.
                  </Alert>
                )}

                {sinEnlazar.isPending ? (
                  <EsqueletoSelector />
                ) : sinEnlazar.error ? (
                  <Alert variant="warning">
                    <Stack gap={2}>
                      <span>No se pudo cargar la lista de vehículos de Motive.</span>
                      <Inline>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void sinEnlazar.refetch()}
                        >
                          Reintentar
                        </Button>
                      </Inline>
                    </Stack>
                  </Alert>
                ) : (
                  <SelectorVehiculoMotive
                    opciones={sinEnlazar.data ?? []}
                    value={eleccion}
                    onChange={setEleccion}
                    sugeridos={sugeridos}
                    {...(vigente && { excluir: vigente.vehicle_id })}
                    disabled={enviando}
                  />
                )}

                <Inline gap={2} justify="between">
                  {vigente ? (
                    <Button
                      variant="danger"
                      disabled={enviando}
                      onClick={() => setConfirmar('quitar')}
                    >
                      Quitar enlace
                    </Button>
                  ) : (
                    <span />
                  )}
                  {vigente === null ? (
                    <Button disabled={eleccion === '' || enviando} onClick={ejecutarEnlazar}>
                      Enlazar
                    </Button>
                  ) : (
                    <Button
                      disabled={eleccion === '' || enviando}
                      onClick={() => setConfirmar('cambiar')}
                    >
                      Cambiar
                    </Button>
                  )}
                </Inline>
              </>
            )}

            <p>{NOTA_REFRESCO_MAPA}</p>
          </Stack>
        </TabPanel>

        <TabPanel value="historia">
          <HistoriaEnlaces historia={historia} />
        </TabPanel>
      </Tabs>
    </Stack>
  );
}
