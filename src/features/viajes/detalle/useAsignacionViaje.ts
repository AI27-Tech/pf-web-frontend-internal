import { ApiError } from '@/lib/api/errors';
import { ErrorAsignacion, MENSAJE_CONFLICTO_ASIGNACION } from '@/lib/api/viajeDetalle';
import type { Avisar, AvisarFalloDeAccion, DetalleVm } from './tiposSeccion';
import { MENSAJE_VIAJE_NO_DISPONIBLE } from './useAvisarFalloAccion';

/**
 * Envío de la asignación atómica de la escolta (E8-T10). El estado del modal vive en
 * `DetalleViaje`: `useDetalleViaje` lo necesita para habilitar la lectura del roster.
 */
export function useAsignacionViaje(
  d: DetalleVm,
  avisar: Avisar,
  avisarFalloDeAccion: AvisarFalloDeAccion,
  cerrar: () => void,
) {
  const confirmar = async (unidades_ids: string[]) => {
    if (unidades_ids.length === 0) {
      throw new Error('Selecciona al menos una unidad para asignar.');
    }

    try {
      await d.asignarEscolta(unidades_ids);
      cerrar();
      avisar('Escolta asignada correctamente', 'success');
    } catch (err) {
      // El formulario conserva la selección y pinta el texto del `Error` que se lanza aquí;
      // nunca el mensaje técnico del `ApiError`. El hook ya relee detalle y roster en 409/400.
      if (err instanceof ApiError && err.kind === 'noAutorizado') throw err;
      let mensaje = 'No se pudo asignar la escolta. Por favor, reintenta.';
      if (err instanceof ErrorAsignacion) {
        // 409 sin causa distinguible (BRECHA-CONTRATO en lib/api/viajeDetalle.ts).
        mensaje = MENSAJE_CONFLICTO_ASIGNACION;
        avisar('No se pudo asignar la escolta.', 'error');
      } else if (err instanceof ApiError && err.kind === 'invalido') {
        // 400 de `operacion` -m: viaje sin fecha y hora del servicio o unidad inexistente.
        mensaje = d.viaje?.fecha_hora_servicio
          ? 'Una de las unidades seleccionadas ya no existe en el roster. Se actualizó la lista; revisa la selección.'
          : 'El viaje no tiene fecha y hora del servicio. Complétala antes de asignar la escolta.';
        avisar('No se pudo asignar la escolta.', 'error');
      } else if (err instanceof ApiError && err.kind === 'prohibido') {
        mensaje = 'No tienes permiso para asignar la escolta de este viaje.';
        avisar(mensaje, 'error');
      } else if (avisarFalloDeAccion(err)) {
        // 404: el viaje ya no está disponible; se avisó y se volvió a la lista.
        mensaje = MENSAJE_VIAJE_NO_DISPONIBLE;
      } else {
        avisar('No se pudo asignar la escolta.', 'error');
      }
      throw new Error(mensaje, { cause: err });
    }
  };

  return { confirmar };
}

export type UsoAsignacionViaje = ReturnType<typeof useAsignacionViaje>;
