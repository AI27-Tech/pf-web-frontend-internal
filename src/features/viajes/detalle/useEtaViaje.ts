import { useState } from 'react';
import { ApiError, esProhibido } from '@/lib/api/errors';
import { ErrorTransicion } from '@/lib/api/viajeDetalle';
import type { Avisar, AvisarFalloDeAccion, DetalleVm } from './tiposSeccion';
import { MENSAJE_VIAJE_NO_DISPONIBLE } from './useAvisarFalloAccion';

/** Modal y envío del ETA manual. */
export function useEtaViaje(
  d: DetalleVm,
  avisar: Avisar,
  avisarFalloDeAccion: AvisarFalloDeAccion,
) {
  const [abierto, setAbierto] = useState(false);

  const confirmar = async (eta_estimado: string) => {
    try {
      await d.fijarEta(eta_estimado);
      setAbierto(false);
      avisar('ETA actualizado correctamente', 'success');
    } catch (err) {
      // Igual que el cierre: el formulario pinta un texto legible, nunca el del `ApiError`.
      if (err instanceof ApiError && err.kind === 'noAutorizado') throw err;
      let mensaje = 'No se pudo guardar el ETA. Por favor, reintenta.';
      if (esProhibido(err)) {
        mensaje = 'No tienes permiso para fijar el ETA de este viaje.';
        avisarFalloDeAccion(err);
      } else if (avisarFalloDeAccion(err)) {
        mensaje = MENSAJE_VIAJE_NO_DISPONIBLE;
      } else if (err instanceof ErrorTransicion) {
        mensaje = 'El viaje ya no admite cambios: está en un estado terminal.';
        avisar('No se puede fijar ETA en un viaje terminal.', 'error');
      } else if (err instanceof ApiError && err.kind === 'invalido') {
        mensaje = 'El ETA no es válido. Revisa la fecha y hora.';
        avisar('Error al guardar el ETA.', 'error');
      } else {
        avisar('Error al guardar el ETA.', 'error');
      }
      throw new Error(mensaje, { cause: err });
    }
  };

  return { abierto, abrir: () => setAbierto(true), cerrar: () => setAbierto(false), confirmar };
}

export type UsoEtaViaje = ReturnType<typeof useEtaViaje>;
