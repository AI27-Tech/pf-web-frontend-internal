/*
 * Presentación de los estados, avisos y acciones del histórico de la solicitud (M14).
 *
 * `Record<EstadoSolicitud, …>` obliga a cubrir cada estado del contrato: si el `bff` agrega uno,
 * el typecheck falla aquí.
 */
import type { EstadoSolicitud } from '@/lib/contracts/solicitudes';
import { desdeHoraDeParedPanel } from '@/lib/fechas';

export const ETIQUETA_ESTADO: Record<EstadoSolicitud, string> = {
  SOLICITADO: 'Solicitado',
  COTIZADO: 'Cotizado',
  PAGADO: 'Pagado',
  APROBADO: 'Aprobado',
  RECHAZADO_POR_AI27: 'Rechazado por AI27',
  RECHAZADO_POR_CLIENTE: 'Rechazado por el cliente',
  CANCELADO_POR_CLIENTE: 'Cancelado por el cliente',
  VENCIDA: 'Vencida',
};

export type VarianteEstado = 'info' | 'warning' | 'primary' | 'secure' | 'alert' | 'neutral';

export const VARIANTE_ESTADO: Record<EstadoSolicitud, VarianteEstado> = {
  SOLICITADO: 'info',
  COTIZADO: 'warning',
  PAGADO: 'primary',
  APROBADO: 'secure',
  RECHAZADO_POR_AI27: 'alert',
  RECHAZADO_POR_CLIENTE: 'neutral',
  CANCELADO_POR_CLIENTE: 'neutral',
  // `VENCIDA` no es terminal: admite un pago tardío (DEC-148 #35). No se pinta como los terminales.
  VENCIDA: 'warning',
};

export type AparienciaEstado = 'soft' | 'outline';

/**
 * Apariencia del `Badge` de cada estado. La paleta tiene pocos tonos: `VENCIDA` comparte variante
 * con `COTIZADO` y se distingue con el contorno.
 */
export const APARIENCIA_ESTADO: Record<EstadoSolicitud, AparienciaEstado> = {
  SOLICITADO: 'soft',
  COTIZADO: 'soft',
  PAGADO: 'soft',
  APROBADO: 'soft',
  RECHAZADO_POR_AI27: 'soft',
  RECHAZADO_POR_CLIENTE: 'soft',
  CANCELADO_POR_CLIENTE: 'soft',
  VENCIDA: 'outline',
};

const ETIQUETA_AVISO: Readonly<Record<string, string>> = {
  nueva: 'Nueva',
  cotizacion_nueva: 'Cotización nueva',
  por_vencer: 'Por vencer',
  cancelacion_con_penalizacion: 'Cancelada con penalización',
  rechazo_de_ai27: 'Rechazada por AI27',
};

/** El contrato deja `avisos` abierto (`string[]`): un valor desconocido se muestra tal cual. */
export function etiquetaAviso(aviso: string): string {
  return ETIQUETA_AVISO[aviso] ?? aviso;
}

const ETIQUETA_ACCION: Readonly<Record<string, string>> = {
  creada: 'Solicitud creada',
  cotizada: 'Cotización enviada',
  recotizada: 'Recotización enviada',
  reprogramada: 'Fecha y hora reprogramada',
  pago_confirmado: 'Pago confirmado',
  pago_confirmado_tardio: 'Pago confirmado tras el vencimiento',
  pago_revertido: 'Pago revertido',
  cotizacion_rechazada: 'Cotización rechazada por el cliente',
  cancelada: 'Solicitud cancelada',
  vencida: 'Cotización vencida',
  aprobada: 'Solicitud aprobada',
  rechazada: 'Solicitud rechazada por AI27',
};

/** El contrato deja `accion` abierto (`string`): una acción desconocida se muestra tal cual. */
export function etiquetaAccion(accion: string): string {
  return ETIQUETA_ACCION[accion] ?? accion;
}

/**
 * `true` si el valor de `DateTimeInput` (hora de pared del panel, DEC-156 #6) no es posterior al
 * instante actual. El servidor aplica la misma regla en `America/Mexico_City` (DEC-148 #66); aquí
 * se compara el instante real, que no depende de la zona del navegador. Un valor vacío o inválido
 * no es "pasado": lo cubre la obligatoriedad.
 */
export function esFechaPasada(valor: string, ahora: Date = new Date()): boolean {
  const iso = desdeHoraDeParedPanel(valor);
  return iso !== '' && new Date(iso).getTime() <= ahora.getTime();
}
