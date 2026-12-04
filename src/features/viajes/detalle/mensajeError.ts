import { ApiError } from '@/lib/api/errors';

/**
 * Texto de error para un formulario. Un `ApiError` lleva un mensaje técnico
 * (`POST /viajes/… → 400`) que nunca se pinta: se usa el respaldo. Un `Error`
 * común ya trae un texto legible armado por la pantalla.
 */
export function mensajeLegible(error: unknown, respaldo: string): string {
  if (error instanceof ApiError) return respaldo;
  return error instanceof Error && error.message ? error.message : respaldo;
}
