/*
 * Modelo de vista del viaje. Adaptación de ViajeResumen del wire a la forma
 * que consume la presentación.
 *
 * Nota: ViajeResumen (listado de la bandeja) trae id, estado, origen, cliente, unidades,
 * destinos y fecha de servicio (tracer.60), pero no condiciones activas. En cambio, ViajeDetalle (detalle individual, E8-T8)
 * incluye condiciones_activas en el contrato generado (tracer.15).
 *
 * El estado se preserva como token literal (string) tal cual lo devuelve bff,
 * sin derivar ni normalizar. La tipificación estricta (EstadoViaje enum) vive
 * en el contrato; aquí preservamos la forma del wire.
 */

import type { ViajeResumen, PaginaViajesResumen, CondicionViaje } from '@/lib/contracts/viajes';

/** Modelo de vista: resumen de viaje con estado y condiciones. */
export interface ViajeVista {
  /** Id único del viaje (procedencia: wire). */
  readonly id: string;

  /** Estado del viaje como token literal del bff, sin normalizar (procedencia: wire). */
  readonly estado: string;

  /** Origen del viaje (procedencia: wire). */
  readonly origen: string;

  /**
   * Condiciones activas del viaje (p. ej. INCIDENCIA, SIN_SENAL).
   *
   * Nota V1: En el listado (ViajeResumen), el bff no las entrega.
   * En el detalle individual (ViajeDetalle, E8-T8), están incluidas en el contrato generado.
   * El campo se modela como opcional; se descomenta en `adaptarItem` cuando
   * el listado las publique. La presentación (filaViaje) ya lo consume (P15, Req 2.5).
   */
  readonly condiciones_activas?: readonly CondicionViaje[];
  /**
   * Cliente del viaje (DEC-149 #11). Solo audiencia Interno. `nombre` falta si el cliente
   * ya no está en `catalogos`: la presentación muestra el `id`.
   */
  readonly cliente?: { readonly id: string; readonly nombre?: string };
  /**
   * Unidades de la escolta vigente. Vacío si el viaje no tiene escolta. `economico` falta si
   * el vehículo no lo tiene capturado: la presentación muestra el `id`.
   */
  readonly unidades: readonly { readonly id: string; readonly economico?: string }[];
  /** Nombres de los destinos en el orden de las paradas (DEC-013). Vacío si el bff no los llena. */
  readonly destinos: readonly string[];
  /** Fecha y hora del servicio como instante UTC; nulo si el viaje no tiene (p. ej. lo creó Operación sin ella). */
  readonly fechaServicio: string | null;
}

/** Página de resúmenes de viajes (adaptación del wire). */
export interface PaginaViajesVista {
  /** Filas adaptadas de la página (preservan orden e índice del wire). */
  readonly filas: readonly ViajeVista[];

  /** Cursor para la siguiente página, o nulo si no hay más. */
  readonly cursorSiguiente: string | null;
}

/**
 * Adapta un ViajeResumen individual preservando el estado como token literal.
 * El estado no se normaliza; se guarda tal cual lo devuelve bff.
 */
export function adaptarItem(wire: ViajeResumen): ViajeVista {
  return {
    id: wire.id,
    estado: wire.estado,
    origen: wire.origen,
    ...(wire.cliente && {
      cliente: {
        id: wire.cliente.id,
        ...(wire.cliente.nombre !== undefined && { nombre: wire.cliente.nombre }),
      },
    }),
    unidades: (wire.unidades ?? []).map((u) => ({
      id: u.id,
      ...(u.economico !== undefined && { economico: u.economico }),
    })),
    destinos: (wire.destinos ?? []).map((d) => d.nombre),
    fechaServicio: wire.fecha_hora_servicio ?? null,
    // Punto de integración de condiciones activas (brecha V1):
    // condiciones_activas: wire.condiciones ?? [],
  };
}

/**
 * Adapta una página del wire, preservando orden e índice. No filtra,
 * no reordena; solo traduce la forma.
 */
export function adaptarPagina(wire: PaginaViajesResumen): PaginaViajesVista {
  return {
    filas: wire.items.map(adaptarItem),
    cursorSiguiente: wire.cursor_siguiente ?? null,
  };
}
