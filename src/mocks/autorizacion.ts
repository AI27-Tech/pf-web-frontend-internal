/*
 * Autorización de los handlers mock: emula la frontera del BFF (Requirement T3).
 *
 * No es lógica del frontend real. Lee el rol del token demo y responde `401` o `403` como
 * lo haría el servidor, usando la misma política de capacidades que la interfaz.
 */
import { HttpResponse } from 'msw';
import { decodificarClaims, rolValido } from '@/lib/contracts/jwt';
import type { Rol } from '@/lib/contracts';
import { puede, type Capacidad } from '@/lib/permisos';

/**
 * Código de segundo factor que acepta `POST /sesion` en el modo mock para todas las cuentas
 * demo. En V1 el factor es obligatorio (bff.yaml `CredencialesEntrada`, DEC-094); el IdP real
 * valida un TOTP, aquí basta este código fijo.
 */
export const CODIGO_SEGUNDO_FACTOR_DEMO = '123456';

/** Rol del token de la petición; `null` si falta o no se puede decodificar. */
export function rolDeSolicitud(request: Request): Rol | null {
  const token = request.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '';
  const claims = decodificarClaims(token);
  return claims ? rolValido(claims) : null;
}

/**
 * `401` sin token válido y `403` si el rol no tiene la capacidad; `null` si pasa.
 * Quien llama devuelve la respuesta cuando no es `null`.
 *
 * Con `permitirSinToken` una petición cuyo token no se puede decodificar pasa sin
 * restricción: lo usan las operaciones que pruebas anteriores llaman con un token de
 * mentira. Un token decodificable sí se evalúa contra la capacidad.
 */
export function autorizarMock(
  request: Request,
  capacidad: Capacidad,
  opciones: { readonly permitirSinToken?: boolean } = {},
): Response | null {
  const rol = rolDeSolicitud(request);
  if (rol === null && opciones.permitirSinToken) return null;
  if (rol === null) {
    return HttpResponse.json(
      { codigo: 'no_autorizado', mensaje: 'token ausente o inválido' },
      { status: 401 },
    );
  }
  if (!puede(rol, capacidad)) {
    return HttpResponse.json(
      { codigo: 'prohibido', mensaje: `el rol ${rol} no puede realizar esta operación` },
      { status: 403 },
    );
  }
  return null;
}
