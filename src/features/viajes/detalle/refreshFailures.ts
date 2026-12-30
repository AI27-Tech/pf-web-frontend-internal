/*
 * Fallos seguidos del refresco del detalle del viaje (E2-T14, decisión del Lead en el PR #56).
 *
 * TanStack Query no lleva la cuenta de fallos seguidos con `retry: false`: reinicia
 * `fetchFailureCount` en cada consulta. El contador vive aquí, por `QueryClient` y por
 * viaje, para que todos los consumidores del mismo detalle (`ViajeShell` y
 * `DetalleViaje`) vean el mismo número.
 */
import type { QueryClient } from '@tanstack/react-query';

/** Fallos seguidos a partir de los cuales el detalle se marca como desactualizado. */
export const STALE_AFTER_FAILURES = 2;

const counters = new WeakMap<QueryClient, Map<string, number>>();

function countersOf(client: QueryClient): Map<string, number> {
  let map = counters.get(client);
  if (!map) {
    map = new Map();
    counters.set(client, map);
  }
  return map;
}

/** Suma un fallo seguido del refresco de un viaje. */
export function recordRefreshFailure(client: QueryClient, id: string): void {
  const map = countersOf(client);
  map.set(id, (map.get(id) ?? 0) + 1);
}

/** Un refresco exitoso reinicia la cuenta. */
export function resetRefreshFailures(client: QueryClient, id: string): void {
  countersOf(client).delete(id);
}

/** Fallos seguidos desde la última lectura exitosa. */
export function refreshFailures(client: QueryClient, id: string): number {
  return counters.get(client)?.get(id) ?? 0;
}
