/*
 * Afordancias de emergencias: funciones puras que deciden si mostrar un gesto.
 *
 * Solo ocultan o muestran controles. La autorización real la decide el `bff` en
 * cada petición (DEC-132). No calculan ventanas de tiempo ni alcance por unidad.
 */
import type { Rol } from '@ai27-tech/contracts/roles';
import type { EstadoEmergencia, Reclamo } from '@/lib/contracts/emergencias';
import { EstadoViaje, esTerminal } from '@/lib/contracts/viajeDetalle';
import { puede } from '@/lib/permisos';

/** Vista mínima del caso que necesitan las afordancias. */
export interface CasoParaAfordancias {
  estado: EstadoEmergencia;
  reclamo_activo?: Reclamo | null;
}

/** Reclamar: solo Reacción, sobre un caso `abierta` sin responsable. */
export function puedeReclamar(rol: Rol | null, caso: CasoParaAfordancias): boolean {
  return puede(rol, 'emergencia.reclamar') && caso.estado === 'abierta' && !caso.reclamo_activo;
}

/** Devolver al pool: el responsable vigente, o supervisor/coordinador sobre cualquier caso. */
export function puedeDevolver(
  rol: Rol | null,
  caso: CasoParaAfordancias,
  sujetoId: string,
): boolean {
  if (caso.estado !== 'en_atencion' || !caso.reclamo_activo) return false;
  if (!puede(rol, 'emergencia.devolver')) return false;
  return caso.reclamo_activo.responsable_id === sujetoId || puede(rol, 'emergencia.gestionarAjeno');
}

/** Resolver: solo Reacción y solo el responsable vigente. */
export function puedeResolver(
  rol: Rol | null,
  caso: CasoParaAfordancias,
  sujetoId: string,
): boolean {
  return (
    puede(rol, 'emergencia.resolver') &&
    caso.estado === 'en_atencion' &&
    caso.reclamo_activo?.responsable_id === sujetoId
  );
}

/** Cerrar: caso ya `resuelta`, para monitoreo o administrador (nunca Reacción ni ejecutivo). */
export function puedeCerrar(rol: Rol | null, caso: CasoParaAfordancias): boolean {
  return caso.estado === 'resuelta' && puede(rol, 'emergencia.cerrar');
}

/*
 * BRECHA-CONTRATO: tracer.48 (`activarEmergenciaInterno`) solo documenta el 409
 * `viaje_en_estado_terminal`. El bff promovido (`internal/agregacion/emergencias.go`,
 * `admiteEmergencia`) además rechaza con 409 `viaje_no_admite_emergencia` cualquier
 * estado fuera del recorrido. En ejecución manda el backend; la UI lo refleja aquí.
 */
/** Estados del recorrido en los que el bff admite activar una emergencia. */
const ESTADOS_QUE_ADMITEN_EMERGENCIA: readonly EstadoViaje[] = [
  EstadoViaje.EnTransito,
  EstadoViaje.EnDestino,
  EstadoViaje.EnDescarga,
];

/** Explicación visible del botón deshabilitado fuera del recorrido. */
export const MOTIVO_ACTIVACION_FUERA_DE_RECORRIDO =
  'La emergencia se activa cuando el viaje está en tránsito, en destino o en descarga.';

/** El estado del viaje admite activar una emergencia (en tránsito, en destino o en descarga). */
export function estadoAdmiteEmergencia(estadoViaje: string): boolean {
  return ESTADOS_QUE_ADMITEN_EMERGENCIA.includes(estadoViaje as EstadoViaje);
}

/**
 * Activar: monitoreo y administrador, con el viaje en el recorrido (en tránsito, en
 * destino o en descarga). Fuera del recorrido el bff responde 409.
 */
export function puedeActivar(rol: Rol | null, estadoViaje: string): boolean {
  return puede(rol, 'emergencia.activar') && estadoAdmiteEmergencia(estadoViaje);
}

/** Anotar: monitoreo y administrador, mientras el caso no esté `cerrada`. */
export function puedeAnotar(rol: Rol | null, caso: CasoParaAfordancias): boolean {
  return puede(rol, 'emergencia.anotar') && caso.estado !== 'cerrada';
}

/**
 * El botón de activar vive en la cabecera del detalle: se muestra si el rol puede y el
 * viaje no es terminal. Fuera del recorrido se muestra deshabilitado (ver `puedeActivar`).
 * Los terminales salen de `esTerminal` del paquete generado; no se copia la lista.
 */
export function puedeMostrarActivacion(rol: Rol | null, estadoViaje: string): boolean {
  return (
    puede(rol, 'emergencia.verDeViaje') &&
    puede(rol, 'emergencia.activar') &&
    !esTerminal(estadoViaje as EstadoViaje)
  );
}
