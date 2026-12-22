import { useState } from 'react';
import { ApiError, esProhibido } from '@/lib/api/errors';
import { ErrorTransicion } from '@/lib/api/viajeDetalle';
import type { Avisar, AvisarFalloDeAccion, DetalleVm } from './tiposSeccion';
import { MENSAJE_VIAJE_NO_DISPONIBLE } from './useAvisarFalloAccion';

/** Modal y envío de la fecha y hora del servicio (E8-T9). */
export function useFechaHoraViaje(
  d: DetalleVm,
  avisar: Avisar,
  avisarFalloDeAccion: AvisarFalloDeAccion,
) {
  const [abierto, setAbierto] = useState(false);

  // Confirmación desde el modal de corregir fecha/hora (E8-T9, Req 3.3-3.4).
  // Al confirmar, la lectura se invalida y `fecha_hora_servicio` queda reflejada.
  const confirmar = async (fecha_hora_servicio: string) => {
    try {
      await d.completarFechaHora(fecha_hora_servicio);
      setAbierto(false);
      avisar('Fecha y hora del servicio registrada', 'success');
    } catch (err) {
      // Igual que el cierre: el formulario pinta un texto legible, nunca el del `ApiError`.
      if (err instanceof ApiError && err.kind === 'noAutorizado') throw err;
      let mensaje = 'No se pudo guardar la fecha y hora. Por favor, reintenta.';
      if (esProhibido(err)) {
        mensaje = 'No tienes permiso para cambiar la fecha y hora del servicio.';
        avisarFalloDeAccion(err);
      } else if (avisarFalloDeAccion(err)) {
        mensaje = MENSAJE_VIAJE_NO_DISPONIBLE;
      } else if (err instanceof ErrorTransicion) {
        mensaje = 'El viaje ya no admite cambios: está en un estado terminal.';
        avisar('No se pudo registrar la fecha y hora.', 'error');
      } else if (err instanceof ApiError && err.kind === 'invalido') {
        // `operacion` -m rechaza con 400 una fecha no posterior al momento de guardar.
        mensaje = 'La fecha y hora del servicio debe ser posterior a este momento.';
        avisar('No se pudo registrar la fecha y hora.', 'error');
      } else {
        avisar('Error al guardar la fecha y hora.', 'error');
      }
      throw new Error(mensaje, { cause: err });
    }
  };

  return { abierto, abrir: () => setAbierto(true), cerrar: () => setAbierto(false), confirmar };
}

export type UsoFechaHoraViaje = ReturnType<typeof useFechaHoraViaje>;
