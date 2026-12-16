/*
 * Tipos compartidos por los hooks de sección del histórico del viaje.
 */
import type { VarianteAviso } from '@/lib/avisos';
import type { useHistoricoViaje } from './useHistoricoViaje';

/** Lo que devuelve `useHistoricoViaje`: listas, mutaciones y banderas de estado. */
export type HistoricoVm = ReturnType<typeof useHistoricoViaje>;

/** `avisar` de `useAvisos`. */
export type Avisar = (mensaje: string, variante?: VarianteAviso) => void;

/** Avisa un fallo de acción: 404 vuelve a la lista, 403 dice falta de permiso. */
export type AvisarFallo = (error: unknown, mensaje: string) => void;
