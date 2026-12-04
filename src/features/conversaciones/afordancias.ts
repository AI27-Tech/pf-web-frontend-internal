import type { Conversacion } from '@/lib/contracts/conversaciones';

// Perder el reclamo no es un estado derivable del dato (un reclamo ajeno o un pool
// vacío ya lo explican): se muestra como `reclamada_por_otro` o `en_pool`.
export type RazonCompositor = 'en_pool' | 'reclamada_por_otro' | 'solo_lectura' | null;
export interface Capacidades {
  puedeReclamar: boolean;
  puedeResponder: boolean;
  puedeDevolverAlPool: boolean;
  puedeMarcarAtendida: boolean;
  /** Transferir el reclamo vigente: el responsable o quien interviene (solo con reclamo activo). */
  puedeTransferir: boolean;
  razonCompositor: RazonCompositor;
}

/** Lo que decide el rol (matriz de permisos); aquí solo se cruza con el estado del dato. */
export interface OpcionesCapacidades {
  /** Instante de referencia, en milisegundos. Por omisión, `Date.now()`. */
  readonly ahora?: number;
  /** El rol puede reclamar en este origen. Por omisión sí. */
  readonly rolReclama?: boolean;
  /**
   * El rol interviene sin reclamo propio: el `administrador` en la conversación de la solicitud
   * (DEC-148 #20, #47). Envía y transfiere el reclamo vigente; no reclama, no devuelve al pool
   * ni marca atendida. Por omisión no.
   */
  readonly rolInterviene?: boolean;
}

/**
 * La conversación admite escritura: `abierta` y con la ventana vigente. `mensajeria` rechaza con
 * 409 `conversacion_solo_lectura` el envío a una `abierta` cuyo `escritura_hasta` ya pasó
 * (DEC-030/041); el estado materializado llega después, por barrido.
 */
export function esEscribible(conversacion: Conversacion, ahora: number = Date.now()): boolean {
  if (conversacion.estado !== 'abierta') return false;
  const hasta = conversacion.escritura_hasta;
  return hasta == null || Date.parse(hasta) > ahora;
}

export function capacidades(
  conversacion: Conversacion,
  sujetoId: string,
  opciones: OpcionesCapacidades = {},
): Capacidades {
  const { ahora = Date.now(), rolReclama = true, rolInterviene = false } = opciones;
  const reclamante = conversacion.reclamo_activo?.responsable_id;
  const esMio = reclamante === sujetoId;
  const escribible = esEscribible(conversacion, ahora);
  const razonCompositor: RazonCompositor = !escribible
    ? 'solo_lectura'
    : esMio || rolInterviene
      ? null
      : !reclamante
        ? 'en_pool'
        : 'reclamada_por_otro';
  return {
    puedeReclamar: escribible && !reclamante && rolReclama,
    puedeResponder: escribible && (esMio || rolInterviene),
    puedeDevolverAlPool: escribible && esMio,
    puedeMarcarAtendida: escribible && esMio,
    // `mensajeria` exige un reclamo activo para transferir, también al que interviene.
    puedeTransferir: escribible && Boolean(reclamante) && (esMio || rolInterviene),
    razonCompositor,
  };
}
export const puedeReclamar = (c: Conversacion, id: string) => capacidades(c, id).puedeReclamar;
export const puedeResponder = (c: Conversacion, id: string) => capacidades(c, id).puedeResponder;
export const puedeDevolverAlPool = (c: Conversacion, id: string) =>
  capacidades(c, id).puedeDevolverAlPool;
export const puedeMarcarAtendida = (c: Conversacion, id: string) =>
  capacidades(c, id).puedeMarcarAtendida;
export const razonCompositor = (c: Conversacion, id: string) => capacidades(c, id).razonCompositor;
