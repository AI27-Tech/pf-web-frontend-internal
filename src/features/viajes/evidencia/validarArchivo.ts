/**
 * Validación del archivo de evidencia antes de pedir la intención de subida. Es defensa en
 * profundidad: la validación definitiva es del BFF y de la política del almacén.
 *
 * PROVISIONAL: el contrato (`bff.yaml`, tracer.52) solo exige `tamano_bytes >= 1` y no fija
 * tipos ni tamaño máximo. Seguridad y Producto definen los límites (DEC-040 describe la
 * evidencia como de bajo volumen). Mientras no lo hagan, estos valores son un punto de partida
 * y se cambian solo aquí.
 */
export const TAMANO_MAXIMO_BYTES = 10 * 1024 * 1024;

export const TIPOS_PERMITIDOS: readonly string[] = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
];

const MEGABYTE = 1024 * 1024;

export interface ArchivoParaValidar {
  readonly name: string;
  readonly type: string;
  readonly size: number;
}

/** Mensaje para el usuario si el archivo no se puede subir; `null` si pasa la validación. */
export function validarArchivoEvidencia(archivo: ArchivoParaValidar): string | null {
  if (archivo.name === '' || archivo.type === '') {
    return 'No se pudo determinar el nombre o el tipo del archivo; no se envió la subida.';
  }
  if (archivo.size < 1) return 'El archivo está vacío.';
  if (archivo.size > TAMANO_MAXIMO_BYTES) {
    return `El archivo supera el tamaño máximo de ${TAMANO_MAXIMO_BYTES / MEGABYTE} MB.`;
  }
  if (!TIPOS_PERMITIDOS.includes(archivo.type)) {
    return 'Este tipo de archivo no está permitido. Usa PDF, JPG, PNG o WebP.';
  }
  return null;
}
