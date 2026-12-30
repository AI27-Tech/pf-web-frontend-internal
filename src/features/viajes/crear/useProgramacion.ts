/*
 * Estado de la sección «Programación» de crear viaje.
 *
 * Fecha y hora son obligatorias y van juntas: el contrato solo acepta un instante
 * completo (`fecha_hora_servicio`). Si falta una, o la fecha es irreal, no se envía.
 */

import { useState } from 'react';

import { resolverFechaHora } from './fechaHora';

export interface Programacion {
  readonly fecha: string;
  readonly setFecha: (fecha: string) => void;
  readonly hora: string;
  readonly setHora: (hora: string) => void;
  readonly errorFecha: string | undefined;
  readonly errorHora: string | undefined;
  /** Instante UTC (RFC 3339) ya combinado; '' si falta o es irreal. */
  readonly iso: string;
  readonly valida: boolean;
}

export function useProgramacion(): Programacion {
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('');

  const fechaHora = resolverFechaHora(fecha, hora);
  const errorFecha =
    fechaHora.estado === 'invalido'
      ? 'Escribe una fecha válida.'
      : fechaHora.estado === 'incompleto' && fechaHora.falta === 'fecha'
        ? 'Indica también la fecha.'
        : undefined;
  const errorHora =
    fechaHora.estado === 'incompleto' && fechaHora.falta === 'hora'
      ? 'Indica también la hora.'
      : undefined;

  return {
    fecha,
    setFecha,
    hora,
    setHora,
    errorFecha,
    errorHora,
    iso: fechaHora.estado === 'valido' ? fechaHora.iso : '',
    valida: fechaHora.estado === 'valido',
  };
}
