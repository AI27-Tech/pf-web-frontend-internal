/*
 * Borrador de la edición de la ficha técnica.
 *
 * El modal desmonta el editor al cerrarse, así que el borrador vive fuera de él: cerrar
 * sin guardar no pierde lo capturado. Sin borrador, el formulario muestra la ficha
 * confirmada. El borrador se construye sobre la ficha vigente en el momento del cambio,
 * aunque aún no haya cargado.
 */

import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';

import type { FichaTecnica } from '@/lib/contracts/fichaTecnica';

import { datosDesdeFicha, type DatosFichaTecnica } from './adaptadorFichaTecnica';

export interface BorradorFicha {
  readonly datos: DatosFichaTecnica;
  readonly cambiarDatos: Dispatch<SetStateAction<DatosFichaTecnica>>;
  /** Hay cambios sin guardar: el usuario tocó el formulario desde la última ficha confirmada. */
  readonly hayCambios: boolean;
  /** Descarta el borrador (tras guardar): el formulario vuelve a mostrar la ficha confirmada. */
  readonly descartar: () => void;
}

export function useBorradorFicha(ficha: FichaTecnica | null): BorradorFicha {
  const [borrador, setBorrador] = useState<DatosFichaTecnica | null>(null);

  const datos = borrador ?? datosDesdeFicha(ficha);
  const cambiarDatos: Dispatch<SetStateAction<DatosFichaTecnica>> = (cambio) =>
    setBorrador((actual) => {
      const base = actual ?? datosDesdeFicha(ficha);
      return typeof cambio === 'function' ? cambio(base) : cambio;
    });

  return { datos, cambiarDatos, hayCambios: borrador !== null, descartar: () => setBorrador(null) };
}
