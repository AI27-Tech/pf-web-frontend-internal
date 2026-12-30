/** Claves de React Query de emergencias. Todas cuelgan de `['emergencias']`. */

/** Prefijo de todo lo de emergencias: invalidarlo refresca bandeja, casos y listas por viaje. */
export const CLAVE_EMERGENCIAS = ['emergencias'] as const;

export const CLAVE_BANDEJA_EMERGENCIAS = ['emergencias', 'bandeja'] as const;

export const claveCasoEmergencia = (eid: string | undefined) =>
  ['emergencias', 'caso', eid ?? null] as const;

export const claveEmergenciasViaje = (viajeId: string) =>
  ['emergencias', 'viaje', viajeId] as const;
