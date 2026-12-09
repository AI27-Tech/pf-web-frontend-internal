/*
 * «Vehículo en Motive» de un vehículo del catálogo (E2-T12, DEC-163, E5-HU-039).
 *
 * Muestra el enlace vigente y su historia, y ofrece según el estado: `Enlazar` (sin enlace y
 * `activa`), `Cambiar` (con enlace y `activa`) y `Quitar enlace` (con enlace). Los `409` se
 * previenen en la interfaz (R8.4): `POST` solo sin enlace, `PUT` solo con enlace y nada de enlazar
 * un vehículo `inactiva`. Un solo envío por acción; ante un error, la selección se conserva.
 */
import { useState } from 'react';
import { Alert, Button, Inline, Modal, Section, SkeletonText, Stack } from '@ai27-tech/ui';
import type { Vehiculo } from '@/lib/contracts/catalogos';
import { etiquetaVehiculo } from '../mensajes';
import { ConfirmarEnlaceDialog, type AccionEnlace } from './ConfirmarEnlaceDialog';
import { EnlaceVigente } from './EnlaceVigente';
import { HistoriaEnlaces } from './HistoriaEnlaces';
import {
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

export interface EnlaceMotiveDialogProps {
  /** Vehículo a gestionar; `null` mantiene el diálogo cerrado. */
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
  const [eleccion, setEleccion] = useState('');
  const [confirmar, setConfirmar] = useState<AccionEnlace | null>(null);
  const [ultima, setUltima] = useState<AccionEnlace | 'enlazar' | null>(null);

  const enviando = enlazar.isPending || cambiar.isPending || quitar.isPending;
  const falla = enlazar.error ?? cambiar.error ?? quitar.error;
  const activa = vehiculo.estado === 'activa';

  const limpiar = () => {
    enlazar.reset();
    cambiar.reset();
    quitar.reset();
  };

  const textoFalla = (): string => {
    // 404 de cambiar o quitar: ya no hay enlace vigente; el estado real se refrescó solo (R5.5, R6.5).
    if (ultima !== 'enlazar' && clasificarErrorEnlace(falla) === 'noEncontrado') {
      return MENSAJE_SIN_ENLACE_VIGENTE;
    }
    return mensajeErrorEnlace(falla);
  };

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
    return (
      <div aria-busy="true" aria-label="Cargando enlace">
        <SkeletonText lines={4} />
      </div>
    );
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

      <Section title="Enlace vigente">
        <EnlaceVigente vigente={vigente} />
      </Section>

      {!activa && vigente === null && (
        <Alert variant="info">
          Este vehículo está inactivo: no se puede enlazar a un vehículo de Motive.
        </Alert>
      )}

      {activa && (
        <Section title={vigente ? 'Cambiar vehículo de Motive' : 'Enlazar vehículo de Motive'}>
          <Stack gap={3}>
            {sinEnlazar.isPending ? (
              <SkeletonText lines={2} />
            ) : sinEnlazar.error ? (
              <Alert variant="warning">
                <Stack gap={2}>
                  <span>No se pudo cargar la lista de vehículos de Motive.</span>
                  <Inline>
                    <Button size="sm" variant="outline" onClick={() => void sinEnlazar.refetch()}>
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
                {...(vigente && { excluir: vigente.vehicle_id })}
                disabled={enviando}
              />
            )}
            <Inline justify="end">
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
          </Stack>
        </Section>
      )}

      {vigente && (
        <Inline justify="start">
          <Button variant="danger" disabled={enviando} onClick={() => setConfirmar('quitar')}>
            Quitar enlace
          </Button>
        </Inline>
      )}

      <Section title="Historia">
        <HistoriaEnlaces historia={historia} />
      </Section>

      <p>{NOTA_REFRESCO_MAPA}</p>

      <ConfirmarEnlaceDialog
        accion={confirmar}
        {...(confirmar === 'cambiar' &&
          eleccion && { detalle: `Nuevo vehículo de Motive: ${eleccion}` })}
        enviando={enviando}
        onConfirmar={ejecutarConfirmada}
        onCancelar={() => setConfirmar(null)}
      />
    </Stack>
  );
}
