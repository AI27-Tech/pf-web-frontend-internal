/**
 * Validación del archivo de evidencia antes de pedir la intención de subida. Es defensa en
 * profundidad: la validación definitiva es del BFF y del almacén.
 *
 * Los límites los fijó DEC-161 (Fabricio y Producto): 10 MB por archivo y los tipos JPG, PNG,
 * WebP, HEIC y PDF. El contrato (`bff.yaml`, tracer.52) solo exige `tamano_bytes >= 1`. DEC-161
 * también pide aplicar el límite en el servidor, pero lo difiere hasta que exista el almacén real
 * (S3, DT-14). Mientras tanto esta pantalla es más estricta que el backend, y está aceptado.
 */
export const TAMANO_MAXIMO_BYTES = 10 * 1024 * 1024;

export const TIPOS_PERMITIDOS: readonly string[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'application/pdf',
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
    return 'Este tipo de archivo no está permitido. Usa JPG, PNG, WebP, HEIC o PDF.';
  }
  return null;
}
