/*
 * Resultado de crear un viaje por Operación: creado, creado con escolta, respuesta
 * insuficiente o creado sin poder confirmar la asignación.
 */

import { Button, Card, CardBody } from '@ai27-tech/ui';

import { mensajeErrorCrearViaje, type ResultadoCrearViaje } from './adaptadorCrearViaje';
import { nombreEstado } from '../detalle/seguimiento';
import { EstadoViajeBadge } from '../EstadoViajeBadge';

export interface ResultadoCreacionProps {
  readonly resultado: ResultadoCrearViaje;
  readonly onContinuar: (viajeId: string) => void;
}

export function ResultadoCreacion({ resultado, onContinuar }: ResultadoCreacionProps) {
  if (resultado.tipo === 'aprobado') {
    return (
      <Card variant="outlined">
        <CardBody role="status">
          <p>Viaje creado correctamente.</p>
          <p>
            Identificador: <strong>{resultado.viaje.id}</strong>
          </p>
          <EstadoViajeBadge estado={resultado.viaje.estado} />
        </CardBody>
      </Card>
    );
  }
  if (resultado.tipo === 'asignado') {
    return (
      <Card variant="outlined">
        <CardBody role="status">
          <p>Viaje creado y escolta confirmada.</p>
          <p>
            Identificador: <strong>{resultado.viaje.id}</strong>
          </p>
          <EstadoViajeBadge estado={resultado.asignacion.estado} />
          <p>Escolta confirmada:</p>
          <ul>
            {resultado.asignacion.unidades.map((unidad) => (
              <li key={unidad.unidad_id}>{unidad.unidad_id}</li>
            ))}
          </ul>
        </CardBody>
      </Card>
    );
  }
  if (resultado.tipo === 'respuesta_insuficiente') {
    return (
      <Card variant="outlined">
        <CardBody role="alert">
          <p>No se puede confirmar el resultado del servicio.</p>
          <p>{resultado.mensaje}</p>
          {resultado.viaje && (
            <p>
              Viaje creado: <strong>{resultado.viaje.id}</strong> (
              {nombreEstado(resultado.viaje.estado)}).
            </p>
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
        <Button variant="secondary" type="button" onClick={() => onContinuar(resultado.viaje.id)}>
          Continuar con el viaje
        </Button>
      </CardBody>
    </Card>
  );
}
