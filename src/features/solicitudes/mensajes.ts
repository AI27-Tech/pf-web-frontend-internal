/*
 * Texto de los rechazos del servidor sobre una solicitud (Requirement T2 y 15). Se decide por el
 * `status`, la clase (`kind`) y el `codigo` de máquina del `bff`, nunca por su `mensaje`. El
 * rechazo no menciona reembolso: se maneja fuera de Argos (DEC-148 #19).
 */
import { ApiError } from '@/lib/api/errors';
import { puede } from '@/lib/permisos';
import type { AccionSolicitud } from './afordancias';

export const TEXTO_ACCION: Record<AccionSolicitud, string> = {
  cotizar: 'enviar la cotización',
  reprogramar: 'reprogramar la solicitud',
  confirmarPago: 'confirmar el pago',
  revertirPago: 'revertir el pago',
  aprobar: 'aprobar la solicitud',
  rechazar: 'rechazar la solicitud',
};

/**
 * Qué hacer cuando falta o ya pasó la fecha y hora del servicio. Quien puede reprogramar (el
 * administrador hereda la facultad de Cotización, DEC-148 #20) lo hace él mismo; el Jefe
 * Operativo se lo pide a Cotización.
 */
export function pistaReprogramar(rol: string | null | undefined): string {
  return puede(rol, 'solicitud.reprogramar')
    ? 'Reprográmala y vuelve a aprobar.'
    : 'Pídele a Cotización que la reprograme y vuelve a aprobar.';
}

const POR_CODIGO: Readonly<Record<string, (rol: string | null | undefined) => string>> = {
  fecha_hora_servicio_requerida: (rol) =>
    `Falta la fecha y hora del servicio. ${pistaReprogramar(rol)}`,
  fecha_hora_servicio_pasada: (rol) =>
    `La fecha y hora del servicio ya pasó. ${pistaReprogramar(rol)}`,
  fecha_pago_fuera_de_vigencia: () =>
    'La fecha del pago debe caer dentro de la vigencia de la última cotización, desde su entrega hasta su último día.',
  transicion_no_permitida: () =>
    'La solicitud cambió de estado y esta acción ya no aplica. Recarga e intenta de nuevo.',
};

/**
 * `400` sin `codigo` propio (sin código o con el genérico `validacion`). Cotizar y reprogramar lo
 * usan para la fecha y hora del servicio en el pasado (DEC-148 #66), y cotizar además para la
 * moneda distinta de `MXN` y el monto negativo (DEC-148 #62). Sin código propio no se puede decir
 * cuál fue: se nombran las causas posibles.
 */
const VALIDACION_POR_ACCION: Readonly<Partial<Record<AccionSolicitud, string>>> = {
  cotizar:
    'El servicio rechazó la cotización. Revisa que la fecha y hora del servicio sea posterior a este momento y que el monto no sea negativo.',
  reprogramar:
    'El servicio rechazó la fecha. La fecha y hora del servicio debe ser posterior a este momento.',
};

const TEXTO_INVALIDO = 'El servicio rechazó los datos. Revisa la captura.';

const TRANSICION_POR_ACCION: Readonly<Partial<Record<AccionSolicitud, string>>> = {
  // Un segundo `VENCIDA → PAGADO` responde lo mismo que un estado de origen inválido (DEC-148 #64).
  confirmarPago:
    'No se pudo confirmar el pago: la solicitud cambió de estado o ya tuvo su pago tardío, que solo se acepta una vez. Recarga para ver su estado.',
};

/** `rol` ajusta los textos que dependen de quién puede reprogramar. */
export function mensajeErrorSolicitud(
  error: unknown,
  accion: AccionSolicitud,
  rol?: string | null,
): string {
  const queHacer = TEXTO_ACCION[accion];
  if (!(error instanceof ApiError)) return `No se pudo ${queHacer}.`;
  const propioDeTransicion = TRANSICION_POR_ACCION[accion];
  if (error.codigo === 'transicion_no_permitida' && propioDeTransicion) return propioDeTransicion;
  const porCodigo = error.codigo ? POR_CODIGO[error.codigo] : undefined;
  if (porCodigo) return porCodigo(rol);
  if (error.status === 400) return VALIDACION_POR_ACCION[accion] ?? TEXTO_INVALIDO;
  switch (error.kind) {
    case 'prohibido':
      return `No tienes permiso para ${queHacer}.`;
    case 'noEncontrado':
      return 'La solicitud ya no está disponible.';
    case 'conflicto':
      return 'La solicitud cambió en otra operación. Recarga e intenta de nuevo.';
    case 'degradado':
      return 'El servicio no está disponible. Reintenta más tarde.';
    // 422 u otro 4xx sin clase propia: el servidor rechazó los datos, no es un fallo de red.
    case 'invalido':
      return TEXTO_INVALIDO;
    case 'red':
      return 'No se pudo conectar con el servicio. Revisa la conexión.';
    default:
      return `No se pudo ${queHacer}.`;
  }
}
