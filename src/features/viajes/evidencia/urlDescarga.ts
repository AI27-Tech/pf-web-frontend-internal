/**
 * La URL de descarga la entrega el BFF y se abre en una pestaña nueva. Se abre solo si usa
 * `https:`: un esquema como `javascript:` o `data:` se ejecutaría al hacer clic en el ancla.
 *
 * DEC-161: `http:` se permite únicamente en desarrollo (por ejemplo, un almacén local sin TLS).
 * El almacén real (S3) usa `https`, así que el marcador `https://almacen.local` también pasa.
 *
 * @param permitirHttp Acepta `http:` además de `https:`. Por omisión, solo en desarrollo
 *   (`import.meta.env.DEV`); un build de producción nunca lo permite.
 */
export function esUrlDescargaSegura(
  url: string,
  permitirHttp: boolean = import.meta.env.DEV,
): boolean {
  try {
    const { protocol } = new URL(url);
    return protocol === 'https:' || (permitirHttp && protocol === 'http:');
  } catch {
    // No es una URL absoluta válida.
    return false;
  }
}

/** La URL de descarga no usa un esquema permitido o no es una URL válida; no se abre. */
export class ErrorUrlDescargaInsegura extends Error {
  constructor() {
    super('La URL de descarga no usa https.');
    this.name = 'ErrorUrlDescargaInsegura';
  }
}
