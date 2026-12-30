/*
 * Avisos (toasts) del dashboard. Los comparten el menú de acciones del encabezado y el panel
 * inferior del detalle, así que viven en el dashboard y se pasan a ambos.
 */
import { useCallback, useRef, useState } from 'react';
import { esNoEncontrado, esProhibido } from '@/lib/api/errors';

/** Mismos textos que `DetalleViaje` para un `403` y un `404` al ejecutar una acción. */
export const MENSAJE_ACCION_SIN_PERMISO = 'No tienes permiso para realizar esta acción.';
export const MENSAJE_VIAJE_NO_DISPONIBLE = 'Este viaje ya no está disponible.';

export interface AvisoItem {
  readonly id: string;
  readonly mensaje: string;
  readonly tipo: 'success' | 'error';
}

export interface AvisosDashboard {
  readonly avisos: readonly AvisoItem[];
  /** Muestra un aviso que se cierra solo a los 4 segundos. */
  readonly avisar: (mensaje: string, tipo?: 'success' | 'error') => void;
  /** 403 y 404 comunes a toda acción: avisa y deja la pantalla intacta. true si lo atendió. */
  readonly avisarFalloDeAccion: (err: unknown) => boolean;
  readonly cerrarAviso: (id: string) => void;
}

export function useAvisosDashboard(): AvisosDashboard {
  const [avisos, setAvisos] = useState<AvisoItem[]>([]);
  const contador = useRef(0);

  const cerrarAviso = useCallback((id: string) => {
    setAvisos((previos) => previos.filter((a) => a.id !== id));
  }, []);

  const avisar = useCallback(
    (mensaje: string, tipo: 'success' | 'error' = 'error') => {
      const id = `aviso-${contador.current++}`;
      setAvisos((previos) => [...previos, { id, mensaje, tipo }]);
      setTimeout(() => cerrarAviso(id), 4000);
    },
    [cerrarAviso],
  );

  const avisarFalloDeAccion = useCallback(
    (err: unknown): boolean => {
      if (esProhibido(err)) {
        avisar(MENSAJE_ACCION_SIN_PERMISO);
        return true;
      }
      if (esNoEncontrado(err)) {
        avisar(MENSAJE_VIAJE_NO_DISPONIBLE);
        return true;
      }
      return false;
    },
    [avisar],
  );

  return { avisos, avisar, avisarFalloDeAccion, cerrarAviso };
}
