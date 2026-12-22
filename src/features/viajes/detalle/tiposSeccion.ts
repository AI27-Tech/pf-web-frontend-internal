import type { UsoAvisos } from '@/lib/avisos';
import type { DetalleViajeHook } from './useDetalleViaje';

/** Lectura y acciones del detalle que comparten las secciones. */
export type DetalleVm = DetalleViajeHook;

/** Agrega un aviso de la pantalla (`useAvisos`). */
export type Avisar = UsoAvisos['avisar'];

/**
 * Atiende el 403 y el 404 comunes a toda acción. Devuelve `true` si el error era uno de
 * los dos y ya lo avisó.
 */
export type AvisarFalloDeAccion = (error: unknown) => boolean;
