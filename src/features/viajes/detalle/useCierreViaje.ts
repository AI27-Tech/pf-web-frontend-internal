import { useState } from 'react';
import { ApiError } from '@/lib/api/errors';
import { ErrorTransicion } from '@/lib/api/viajeDetalle';
import type { MotivoCierre } from '@/lib/contracts/cierreViaje';
import { ventanaTrasCierre } from './cierreViaje';
import type { Avisar, AvisarFalloDeAccion, DetalleVm } from './tiposSeccion';
import { MENSAJE_VIAJE_NO_DISPONIBLE } from './useAvisarFalloAccion';

/** Modal y envío del cierre del servicio (E8-T14). */
export function useCierreViaje(
  d: DetalleVm,
  avisar: Avisar,
  avisarFalloDeAccion: AvisarFalloDeAccion,
) {
  /** true cuando el modal de motivo de cierre está abierto. */
  const [abierto, setAbierto] = useState(false);

  // Confirmación del cierre del servicio (E8-T14).
  const confirmar = async (motivo: MotivoCierre) => {
    try {
      await d.cerrarServicio(motivo);
      setAbierto(false);
      avisar(
        `Servicio cerrado. La conversación aceptará mensajes durante ${ventanaTrasCierre(motivo)} y después pasará a sólo lectura.`,
        'success',
      );
    } catch (err) {
      let mensaje = 'No se pudo cerrar el servicio. Revisa tu conexión e inténtalo de nuevo.';

      if (err instanceof ErrorTransicion) {
        if (err.codigo === 'cierre_anticipado_requiere_incidencia') {
          mensaje = 'El cierre anticipado requiere una incidencia abierta';
        } else if (err.codigo === 'cierre_anticipado_solo_por_incidencia') {
          mensaje = 'El cierre anticipado solo es válido por incidencia';
        } else {
          // Incluye el `conflicto` que el runtime actual usa como código genérico.
          mensaje =
            'El cierre no es posible en el estado actual del viaje. Se actualizó el detalle; puedes reintentar.';
        }
        avisar(mensaje, 'error');
      } else if (err instanceof ApiError && err.status === 400) {
        mensaje = 'El motivo de cierre no es válido';
        avisar(mensaje, 'error');
      } else if (err instanceof ApiError && err.status === 403) {
        mensaje = 'El cierre requiere Jefe Operativo o Administrador';
        avisar(mensaje, 'error');
      } else if (avisarFalloDeAccion(err)) {
        mensaje = MENSAJE_VIAJE_NO_DISPONIBLE;
      } else {
        avisar(mensaje, 'error');
      }

      // El formulario conserva el motivo y pinta este mensaje en su campo.
      throw new Error(mensaje, { cause: err });
    }
  };

  return { abierto, abrir: () => setAbierto(true), cerrar: () => setAbierto(false), confirmar };
}

export type UsoCierreViaje = ReturnType<typeof useCierreViaje>;
