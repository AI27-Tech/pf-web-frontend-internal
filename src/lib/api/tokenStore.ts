/*
 * Custodia de la sesión.
 *
 * El refreshToken vive únicamente en memoria: no se persiste en localStorage ni
 * sessionStorage. El accessToken y los metadatos de sesión conservan la
 * persistencia provisional existente para que una recarga pueda llegar al
 * siguiente 401; después de la recarga ya no hay refreshToken utilizable y el
 * corte es la reacción esperada.
 */

import { audienciaDeRol, decodificarClaims, rolValido, type Sesion } from '../contracts';

export interface TokenStore {
  cargar(): Sesion | null;
  guardar(sesion: Sesion): void;
  limpiar(): void;
}

const STORAGE_KEY = 'ai27.panel.sesion';
let refreshTokenEnMemoria: string | undefined;
let sesionEnMemoria: Sesion | null = null;

/**
 * Reconstruye la sesión desde lo guardado sin creer en el `usuario` persistido: el
 * rol y el id salen de los claims del `accessToken` (`decodificarClaims` y
 * `rolValido`), igual que al iniciar sesión. Editar `usuario.rol` en el navegador
 * no cambia nada. Devuelve null si los datos están malformados, si el rol no es uno
 * de los ocho de DEC-045/DEC-053 o si la audiencia no es Interno (DEC-054). Es solo
 * coherencia de interfaz: la autoridad es el servidor en cada petición.
 */
function sesionDesdePersistida(valor: unknown): Sesion | null {
  if (typeof valor !== 'object' || valor === null) return null;
  const { sesionId, accessToken, expiraEn } = valor as Record<string, unknown>;
  if (
    typeof sesionId !== 'string' ||
    typeof accessToken !== 'string' ||
    typeof expiraEn !== 'number' ||
    !Number.isFinite(expiraEn)
  ) {
    return null;
  }

  const claims = decodificarClaims(accessToken);
  if (claims === null) return null;
  const rol = rolValido(claims);
  if (rol === null) return null;
  const audiencia = audienciaDeRol(rol);
  // El panel es solo de audiencia Interno (DEC-054).
  if (audiencia !== 'Interno') return null;

  return { sesionId, accessToken, expiraEn, usuario: { id: claims.sub, rol, audiencia } };
}

function cargarPersistida(): Sesion | null {
  const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
  if (raw === null || raw === undefined) return null;
  let sesion: Sesion | null;
  try {
    sesion = sesionDesdePersistida(JSON.parse(raw));
  } catch {
    sesion = null;
  }
  // Una sesión guardada inválida se descarta: el usuario inicia sesión de nuevo.
  if (sesion === null) globalThis.localStorage?.removeItem(STORAGE_KEY);
  return sesion;
}

function guardarPersistida(sesion: Sesion): void {
  globalThis.localStorage?.setItem(
    STORAGE_KEY,
    JSON.stringify({
      sesionId: sesion.sesionId,
      accessToken: sesion.accessToken,
      expiraEn: sesion.expiraEn,
      usuario: sesion.usuario,
    }),
  );
}

export const tokenStore: TokenStore = {
  cargar() {
    if (sesionEnMemoria !== null) return sesionEnMemoria;
    const persistida = cargarPersistida();
    if (persistida === null) return null;
    sesionEnMemoria = persistida;
    return persistida;
  },

  guardar(sesion) {
    sesionEnMemoria = sesion;
    refreshTokenEnMemoria = sesion.refreshToken;
    guardarPersistida(sesion);
  },

  limpiar() {
    sesionEnMemoria = null;
    refreshTokenEnMemoria = undefined;
    globalThis.localStorage?.removeItem(STORAGE_KEY);
  },
};

/** Solo el cliente HTTP necesita consultar el refreshToken efímero. */
export function obtenerRefreshTokenEnMemoria(): string | undefined {
  return refreshTokenEnMemoria;
}
