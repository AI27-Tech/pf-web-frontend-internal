/**
 * Aviso que una pantalla deja para la siguiente al navegar (p. ej. «Viaje creado.» al pasar de
 * crear viaje al detalle). Vive solo en memoria y se toma una sola vez.
 */
import type { VarianteAviso } from './useAvisos';

export interface AvisoPendiente {
  readonly mensaje: string;
  readonly variante: VarianteAviso;
}

let pendiente: AvisoPendiente | null = null;

/** Deja el aviso para la próxima pantalla. Uno nuevo reemplaza al que no se haya tomado. */
export function dejarAvisoPendiente(mensaje: string, variante: VarianteAviso = 'success'): void {
  pendiente = { mensaje, variante };
}

/** Devuelve el aviso pendiente y lo borra; `null` si no hay. */
export function tomarAvisoPendiente(): AvisoPendiente | null {
  const aviso = pendiente;
  pendiente = null;
  return aviso;
}
