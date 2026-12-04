/*
 * Custodia de la sesión.
 *
 * La sesión completa (accessToken, refreshToken y usuario) vive únicamente en
 * memoria: no se persiste en localStorage ni en sessionStorage. Recargar la página
 * pide iniciar sesión de nuevo. Es la misma política que DEC-102 fijó para el
 * refreshToken, extendida al accessToken y al usuario (decidido, pendiente de
 * registro como DEC). La cookie HttpOnly sigue siendo la evolución de seguridad y
 * exige cambiar el contrato.
 *
 * El usuario no se guarda aparte: sale de los claims del accessToken al iniciar o
 * refrescar la sesión (`parseSesion`). La autoridad es el servidor en cada petición.
 */

import type { Sesion } from '../contracts';

export interface TokenStore {
  cargar(): Sesion | null;
  guardar(sesion: Sesion): void;
  limpiar(): void;
}

/**
 * Clave que las versiones anteriores usaban para persistir la sesión. Ya no se
 * escribe ni se lee; se borra para no dejar un token vivo en navegadores que
 * quedaron con la sesión guardada.
 */
const CLAVE_PERSISTIDA_ANTERIOR = 'ai27.panel.sesion';

let refreshTokenEnMemoria: string | undefined;
let sesionEnMemoria: Sesion | null = null;

function borrarPersistidaAnterior(): void {
  try {
    globalThis.localStorage?.removeItem(CLAVE_PERSISTIDA_ANTERIOR);
  } catch {
    // Sin acceso al almacenamiento (modo privado o política del navegador): no hay nada que borrar.
  }
}

borrarPersistidaAnterior();

export const tokenStore: TokenStore = {
  cargar() {
    return sesionEnMemoria;
  },

  guardar(sesion) {
    sesionEnMemoria = sesion;
    refreshTokenEnMemoria = sesion.refreshToken;
  },

  limpiar() {
    sesionEnMemoria = null;
    refreshTokenEnMemoria = undefined;
    borrarPersistidaAnterior();
  },
};

/** Solo el cliente HTTP necesita consultar el refreshToken efímero. */
export function obtenerRefreshTokenEnMemoria(): string | undefined {
  return refreshTokenEnMemoria;
}
