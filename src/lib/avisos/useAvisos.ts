/**
 * Lista de avisos efímeros de una pantalla.
 *
 * Solo guarda la lista. El cierre automático lo programa cada `Toast` de
 * `@ai27-tech/ui` (prop `duration`), que cancela su temporizador al desmontarse:
 * al salir de la pantalla no queda ningún temporizador pendiente.
 */
import { useCallback, useRef, useState } from 'react';

export type VarianteAviso = 'success' | 'error';

/** Milisegundos hasta el cierre automático de un aviso de éxito. */
export const DURACION_AVISO_MS = 4000;

/** Milisegundos hasta el cierre automático de un aviso de error: da tiempo a leer qué falló. */
export const DURACION_AVISO_ERROR_MS = 8000;

const DURACION_POR_VARIANTE: Record<VarianteAviso, number> = {
  success: DURACION_AVISO_MS,
  error: DURACION_AVISO_ERROR_MS,
};

export interface Aviso {
  readonly id: string;
  readonly mensaje: string;
  readonly variante: VarianteAviso;
  readonly duracionMs: number;
}

export interface OpcionesAviso {
  /**
   * Milisegundos hasta el cierre automático. Por defecto, `DURACION_AVISO_MS` para éxito y
   * `DURACION_AVISO_ERROR_MS` para error.
   */
  readonly duracionMs?: number;
}

export interface UsoAvisos {
  readonly avisos: readonly Aviso[];
  /** Agrega un aviso. La variante por defecto es `error`. */
  readonly avisar: (mensaje: string, variante?: VarianteAviso, opciones?: OpcionesAviso) => void;
  /** Quita un aviso. Un id que ya no existe no hace nada. */
  readonly cerrar: (id: string) => void;
}

export function useAvisos(): UsoAvisos {
  const [avisos, setAvisos] = useState<readonly Aviso[]>([]);
  const contador = useRef(0);

  const avisar = useCallback(
    (mensaje: string, variante: VarianteAviso = 'error', opciones?: OpcionesAviso) => {
      const id = `aviso-${contador.current++}`;
      const duracionMs = opciones?.duracionMs ?? DURACION_POR_VARIANTE[variante];
      setAvisos((previos) => [...previos, { id, mensaje, variante, duracionMs }]);
    },
    [],
  );

  const cerrar = useCallback((id: string) => {
    setAvisos((previos) => previos.filter((aviso) => aviso.id !== id));
  }, []);

  return { avisos, avisar, cerrar };
}
