/*
 * Resultado de crear un viaje por Operación cuando no se pudo confirmar todo: respuesta
 * insuficiente o viaje creado sin poder confirmar la asignación. El éxito no se pinta aquí:
 * la pantalla navega al detalle del viaje.
 */

import { Button, Card, CardBody } from '@ai27-tech/ui';

import { mensajeErrorCrearViaje, type ResultadoCrearViaje } from './adaptadorCrearViaje';
import { nombreEstado } from '../detalle/seguimiento';

export type ResultadoSinConfirmar = Extract<
  ResultadoCrearViaje,
  { tipo: 'asignacion_fallida' | 'respuesta_insuficiente' }
>;

export interface ResultadoCreacionProps {
  readonly resultado: ResultadoSinConfirmar;
  readonly onIrAlViaje: (viajeId: string) => void;
}

export function ResultadoCreacion({ resultado, onIrAlViaje }: ResultadoCreacionProps) {
  if (resultado.tipo === 'respuesta_insuficiente') {
    return (
      <Card variant="outlined">
        <CardBody role="alert">
          <p>No se puede confirmar el resultado del servicio.</p>
          <p>{resultado.mensaje}</p>
          {resultado.viaje && (
            <>
              <p>
                Viaje creado: <strong>{resultado.viaje.id}</strong> (
                {nombreEstado(resultado.viaje.estado)}).
              </p>
              <BotonIrAlViaje viajeId={resultado.viaje.id} onIrAlViaje={onIrAlViaje} />
            </>
          )}
        </CardBody>
      </Card>
    );
  }
  return (
    <Card variant="outlined">
      <CardBody role="alert">
        <p>
          El viaje {resultado.viaje.id} quedó en {nombreEstado(resultado.viaje.estado)}, pero la
          asignación no pudo confirmarse.
        </p>
        <p>{mensajeErrorCrearViaje(resultado.error, 'asignarRecursos')}</p>
        <p>La escolta puede intentarse desde el detalle del viaje.</p>
        <BotonIrAlViaje viajeId={resultado.viaje.id} onIrAlViaje={onIrAlViaje} />
      </CardBody>
    </Card>
  );
}

function BotonIrAlViaje({
  viajeId,
  onIrAlViaje,
}: {
  readonly viajeId: string;
  readonly onIrAlViaje: (viajeId: string) => void;
}) {
  return (
    <Button variant="secondary" type="button" onClick={() => onIrAlViaje(viajeId)}>
      Ir al viaje
    </Button>
  );
}
