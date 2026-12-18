/*
 * Constantes del cliente. Las bases vienen de variables de entorno; este módulo
 * solo las lee. Acceso por PUNTO a import.meta.env: es lo que Vite sustituye
 * estáticamente.
 */

/** bff: la única superficie HTTP. Vacío = mismo origen (así corre en modo mock). */
export const API_BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? '';

/** Cadencia por defecto del polling de la bandeja de conversaciones. */
export const CONVERSACIONES_POLLING_MS_DEFECTO = 15_000;

/**
 * Interpreta la cadencia del polling (ms) a partir de la variable de entorno.
 * Solo acepta un entero positivo escrito en dígitos; cualquier otro valor
 * (vacío, texto, cero, negativo, decimal, notación científica) usa el defecto.
 * La cadencia es configuración del cliente, no parte del contrato (E8-T15, Req 11.3).
 */
export function leerCadenciaPolling(
  valor: unknown,
  defecto: number = CONVERSACIONES_POLLING_MS_DEFECTO,
): number {
  if (typeof valor !== 'string' || !/^\d+$/.test(valor.trim())) {
    return defecto;
  }
  const ms = Number(valor.trim());
  return Number.isSafeInteger(ms) && ms > 0 ? ms : defecto;
}

/** Cadencia del polling de la bandeja de conversaciones (`VITE_CONVERSACIONES_POLLING_MS`). */
export const CONVERSACIONES_POLLING_MS: number = leerCadenciaPolling(
  import.meta.env.VITE_CONVERSACIONES_POLLING_MS,
);

/** Cadencia por defecto del polling de posiciones de la escolta (DEC-159, corte C). */
export const POSICIONES_POLLING_MS_DEFECTO = 30_000;

/** Cadencia del polling de posiciones en el detalle del viaje (`VITE_POSICIONES_POLLING_MS`). */
export const POSICIONES_POLLING_MS: number = leerCadenciaPolling(
  import.meta.env.VITE_POSICIONES_POLLING_MS,
  POSICIONES_POLLING_MS_DEFECTO,
);

/** Prefijo de versión de la superficie HTTP de bff. */
export const API_PREFIX = '/api/v1';

/**
 * Margen con el que se refresca la sesión antes de expirar. El refresco es el
 * punto donde bff reevalúa los claims; refrescar con holgura acota la ventana.
 */
export const SESSION_REFRESH_MARGIN_MS = 60_000;

/**
 * Espera inicial y tope entre reintentos cuando la renovación falla por red o por un 5xx.
 * Con el margen de 60 s caben unos cinco intentos (2, 4, 8, 15 y 15 s) antes de que
 * el accessToken expire.
 */
export const SESSION_RETRY_BASE_MS = 2_000;
export const SESSION_RETRY_MAX_MS = 15_000;

/** Cadencia del polling de la bandeja y del caso de emergencias (VITE_EMERGENCIAS_POLLING_MS). */
export const EMERGENCIAS_POLLING_MS: number = leerCadenciaPolling(
  import.meta.env.VITE_EMERGENCIAS_POLLING_MS,
);

/**
 * Tiempo en que una consulta se considera fresca. Evita refetch al remontar una pantalla en pocos
 * segundos; el sondeo (refetchInterval) y las invalidaciones tras mutar lo ignoran.
 */
export const CONSULTA_STALE_TIME_MS = 5_000;
