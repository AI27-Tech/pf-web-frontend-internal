/*
 * Preferencia del usuario: menú lateral colapsado o expandido. Se guarda en localStorage para
 * que el menú conserve su estado al recargar o volver a entrar. Un valor ausente o inválido
 * significa expandido.
 */
const CLAVE_MENU_COLAPSADO = 'ai27.menu.colapsado';

export function leerMenuColapsado(): boolean {
  return globalThis.localStorage?.getItem(CLAVE_MENU_COLAPSADO) === 'true';
}

export function guardarMenuColapsado(colapsado: boolean): void {
  globalThis.localStorage?.setItem(CLAVE_MENU_COLAPSADO, String(colapsado));
}
