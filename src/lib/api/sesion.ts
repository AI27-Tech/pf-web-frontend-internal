/*
 * Wrapper de dominio para la sesión. Superficie de audiencia interna.
 *
 *   POST   /sesion          → iniciar sesión (login contra bff, no contra Cognito)
 *   POST   /sesion/refresh  → refrescar; es donde los claims se reevalúan
 *   DELETE /sesion          → cerrar sesión
 *
 * Traduce la forma del wire (snake_case, tipada desde el contrato generado) al
 * modelo de la app con `parseSesion`. features/ y routes/ llaman aquí, nunca a
 * client.ts.
 *
 * El panel es solo de audiencia Interno (DEC-054, DEC-141 #2). El contrato no
 * separa el login por audiencia, así que una cuenta `cliente` recibe sesión: aquí
 * se rechaza, se cierra en el servidor y nunca llega al TokenStore.
 */

import {
  parseSesion,
  type CredencialesEntrada,
  type RefrescoEntrada,
  type Sesion,
  type SesionWire,
} from '../contracts';
import { request } from './client';
import { ApiError } from './errors';
import { cortarSesion } from './sessionCut';

/**
 * Código local (no viene del `bff`) con el que se marca el rechazo de una sesión de
 * audiencia Cliente. La UI lo distingue por aquí, no por el mensaje.
 */
export const CODIGO_CUENTA_DE_CLIENTE = 'cuenta_de_cliente';

const MENSAJE_CUENTA_DE_CLIENTE = 'Esta cuenta es del portal de clientes.';

/** true si el error es el rechazo de una cuenta de audiencia Cliente. */
export function esCuentaDeCliente(error: unknown): boolean {
  return error instanceof ApiError && error.codigo === CODIGO_CUENTA_DE_CLIENTE;
}

/** Cierra en el servidor una sesión que el panel no acepta. Best-effort: el rechazo sigue igual. */
async function descartarEnServidor(sesion: Sesion): Promise<void> {
  try {
    await cerrarSesion(sesion.accessToken);
  } catch {
    // Si el cierre falla, la sesión expira sola; el panel ya no la guarda.
  }
}

/** Inicia sesión contra bff. Un 401 se presenta como credenciales inválidas. */
export async function iniciarSesion(credenciales: CredencialesEntrada): Promise<Sesion> {
  let sesion: Sesion;
  try {
    const wire = await request<SesionWire>('/sesion', { method: 'POST', body: credenciales });
    sesion = parseSesion(wire);
  } catch (error) {
    // Un segundo factor ausente o inválido llega con el mismo 401 uniforme (DEC-094).
    if (error instanceof ApiError && error.kind === 'noAutorizado') {
      throw new ApiError(
        'invalidCredentials',
        'Usuario, contraseña o código incorrectos',
        error.status,
      );
    }
    throw error;
  }
  if (sesion.usuario.audiencia !== 'Interno') {
    await descartarEnServidor(sesion);
    throw new ApiError('prohibido', MENSAJE_CUENTA_DE_CLIENTE, undefined, CODIGO_CUENTA_DE_CLIENTE);
  }
  return sesion;
}

/**
 * Refresca la sesión. El refresco reevalúa claims (ver README, "Sobre la sesión").
 * Si el rol reevaluado ya es de audiencia Cliente, se cierra la sesión en el
 * servidor, se ejecuta el corte con su motivo y se lanza `sesionFinalizada`.
 */
export async function refrescarSesion(refreshToken: string): Promise<Sesion> {
  const body: RefrescoEntrada = { refresh_token: refreshToken };
  const wire = await request<SesionWire>('/sesion/refresh', {
    method: 'POST',
    body,
  });
  const sesion = parseSesion(wire);
  if (sesion.usuario.audiencia !== 'Interno') {
    await descartarEnServidor(sesion);
    cortarSesion(CODIGO_CUENTA_DE_CLIENTE);
    throw new ApiError(
      'sesionFinalizada',
      MENSAJE_CUENTA_DE_CLIENTE,
      401,
      CODIGO_CUENTA_DE_CLIENTE,
    );
  }
  return sesion;
}

/** Cierra la sesión en bff. Best-effort desde la perspectiva del cliente. */
export async function cerrarSesion(accessToken: string): Promise<void> {
  await request<void>('/sesion', { method: 'DELETE', accessToken });
}
