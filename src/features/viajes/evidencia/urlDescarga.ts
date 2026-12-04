/**
 * La URL de descarga la entrega el BFF y se abre en una pestaña nueva. Se abre solo si usa
 * `https:`: un esquema como `javascript:` o `data:` se ejecutaría al hacer clic en el ancla.
 */
export function esUrlDescargaSegura(url: string): boolean {
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    // No es una URL absoluta válida.
    return false;
  }
}

/** La URL de descarga no usa `https:` o no es una URL válida; no se abre. */
export class ErrorUrlDescargaInsegura extends Error {
  constructor() {
    super('La URL de descarga no usa https.');
    this.name = 'ErrorUrlDescargaInsegura';
  }
}
