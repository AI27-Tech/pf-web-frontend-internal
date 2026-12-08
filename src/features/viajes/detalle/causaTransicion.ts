/**
 * Determinación de qué transiciones requieren una causa (motivo).
 *
 * Módulo puro. El contrato generado (`@ai27-tech/contracts/estados`) NO expone
 * metadato de "requiere causa" por arista: solo publica las aristas permitidas.
 * Por eso la regla vive aquí, declarada explícitamente y derivada de las
 * decisiones de dominio:
 *
 * - El panel aún no ofrece cancelar, así que no hay destino que pida causa (ver abajo).
 * - Con `tracer.45` el rechazo ya no es del viaje: es de la solicitud (M14).
 *
 * Si en el futuro el contrato publica este metadato por arista, este módulo se
 * reemplaza por esa fuente generada (punto único de cambio, igual que la brecha
 * de contrato de `lib/contracts/viajeDetalle.ts`).
 */

import type { EstadoViaje as TEstadoViaje } from '@/lib/contracts/viajeDetalle';

/**
 * Estados destino cuya transición exige una causa obligatoria. La causa quedaría
 * en el histórico (actor + marca de tiempo los añade `operacion`).
 *
 * Vacío hoy: `CANCELADO_POR_CLIENTE` se retiró porque el panel interno todavía no
 * ofrece ese destino. PENDIENTE: DEC-156 #1 y #2 (tracer.49) permiten que
 * `jefe_operativo` y `administrador` cancelen en nombre del cliente con motivo
 * obligatorio (`operacion` responde 400 sin él). Al construir esa acción hay que
 * volver a agregar `CanceladoPorCliente` a este conjunto.
 */
const DESTINOS_QUE_REQUIEREN_CAUSA: ReadonlySet<TEstadoViaje> = new Set<TEstadoViaje>([]);

/**
 * Indica si transicionar al estado destino dado exige capturar una causa antes
 * de enviar la transición (Req 2.5).
 *
 * @param destino Estado destino de la transición (`EstadoViaje`).
 * @returns `true` si el destino requiere causa obligatoria.
 */
export function requiereCausa(destino: TEstadoViaje): boolean {
  return DESTINOS_QUE_REQUIEREN_CAUSA.has(destino);
}
