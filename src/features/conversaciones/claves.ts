/** Claves de React Query de conversaciones. Todas cuelgan de `['conversaciones']`. */
import type { OrigenConversaciones } from './useTrabajoBandeja';

export const CLAVE_CONVERSACIONES = ['conversaciones'] as const;

/** Prefijo de todas las bandejas (viaje y solicitud): sirve para invalidarlas juntas. */
export const CLAVE_BANDEJAS_CONVERSACIONES = ['conversaciones', 'bandeja'] as const;

export const claveBandejaConversaciones = (origen: OrigenConversaciones) =>
  ['conversaciones', 'bandeja', origen] as const;

export const claveDetalleConversacion = (id: string | undefined) =>
  ['conversaciones', 'detalle', id ?? null] as const;
