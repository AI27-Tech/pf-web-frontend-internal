/*
 * Variantes de `canal` del detalle y de las posiciones del viaje (E2-T15, DEC-170 #12 a #18).
 * Ausente significa «sin información»: no es error ni aviso.
 */
import type { CanalSenal } from '@/lib/contracts/viajeDetalle';

/** Instante de la falla usado por los mocks y las pruebas (UTC). */
export const CANAL_CAIDO_DESDE = '2026-12-17T20:30:00.000Z';

export const canalNormal: CanalSenal = { estado: 'normal' };
export const canalCaidoConDesde: CanalSenal = { estado: 'caido', desde: CANAL_CAIDO_DESDE };
export const canalCaidoSinDesde: CanalSenal = { estado: 'caido' };
/** Un estado que el panel aún no conoce: se trata como sin aviso. */
export const canalEstadoDesconocido = { estado: 'degradado' } as unknown as CanalSenal;
/** Canal ausente: el campo no viaja en la respuesta. */
export const canalAusente = undefined;
