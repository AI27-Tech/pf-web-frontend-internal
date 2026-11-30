/*
 * Validaciones de los formularios de catálogos (vehículo y custodio).
 *
 * Son funciones puras: reciben lo capturado y devuelven un texto de error por campo. La
 * autoridad sigue siendo el servidor (400 al guardar); estas reglas solo avisan antes de
 * enviar.
 *
 * Qué es del contrato y qué es convención de la UI:
 * - Obligatorios por contrato (`catalogos`): el `tipo` del vehículo y el `nombre` del custodio.
 * - El contrato NO fija formato ni largo para económico, placas, nombre ni teléfono. La regla
 *   del teléfono de abajo es una convención de la UI (caracteres permitidos y de 7 a 15 dígitos,
 *   el máximo de E.164). Si Producto define otra, se cambia aquí y en nada más.
 */

/** Dígitos aceptados en un teléfono. 15 es el máximo de E.164; 7 es un piso permisivo. */
export const DIGITOS_TELEFONO = { min: 7, max: 15 } as const;

const CARACTERES_TELEFONO = /^[\d\s+()\-.]+$/;

export interface ErroresVehiculo {
  readonly tipo?: string;
}

export function validarVehiculo(valores: { readonly tipo: string | undefined }): ErroresVehiculo {
  return valores.tipo === undefined ? { tipo: 'Elige coche o moto.' } : {};
}

export interface ErroresCustodio {
  readonly nombre?: string;
  readonly telefono?: string;
}

export interface ValoresCustodio {
  readonly nombre: string;
  readonly telefono: string;
}

/** Error del teléfono, o `undefined` si es válido. Vacío es válido: el campo es opcional. */
export function validarTelefono(valor: string): string | undefined {
  const telefono = valor.trim();
  if (telefono === '') return undefined;
  if (!CARACTERES_TELEFONO.test(telefono)) {
    return 'Usa solo números, espacios y los signos + ( ) - .';
  }
  const digitos = telefono.replace(/\D/g, '').length;
  if (digitos < DIGITOS_TELEFONO.min || digitos > DIGITOS_TELEFONO.max) {
    return `El teléfono debe tener entre ${DIGITOS_TELEFONO.min} y ${DIGITOS_TELEFONO.max} dígitos.`;
  }
  return undefined;
}

/**
 * Valida un custodio. En edición se pasa el `original`: un campo que no se tocó no se vuelve a
 * validar, para que un dato antiguo con otro formato no impida guardar un cambio ajeno (por
 * ejemplo, desactivarlo).
 */
export function validarCustodio(
  valores: ValoresCustodio,
  original?: ValoresCustodio,
): ErroresCustodio {
  const errores: { nombre?: string; telefono?: string } = {};
  if (valores.nombre.trim() === '') errores.nombre = 'Escribe el nombre del custodio.';
  const telefonoSinCambio = original !== undefined && valores.telefono.trim() === original.telefono;
  const errorTelefono = telefonoSinCambio ? undefined : validarTelefono(valores.telefono);
  if (errorTelefono) errores.telefono = errorTelefono;
  return errores;
}
