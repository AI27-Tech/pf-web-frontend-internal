/*
 * Wrapper del enlace de vehículos de Motive (E2-T12, DEC-163, bff tracer.55).
 *
 * Crean, cambian, quitan y leen `jefe_operativo`, `coordinador` y `administrador`. La guarda de
 * rol la aplica el `bff`: aquí no se decide nada, solo se reenvía y se propaga el `ApiError`
 * (con su `codigo`, si lo trae). El cuerpo de crear y cambiar lleva solo `vehicle_id`.
 */
import type {
  EnlaceMotive,
  EnlaceMotiveEntrada,
  EnlaceMotiveVehiculo,
  PaginaEnlacesMotive,
  PaginaVehiculosMotiveSinEnlazar,
  VehiculoMotiveSinEnlazar,
} from '../contracts/enlacesMotive';
import { request } from './client';

/**
 * Tope de páginas por recorrido (DEC-169 #8). El servidor decide el tamaño de página (hasta 100):
 * el tope evita un bucle sin fin si el cursor nunca termina. Es una propuesta; DEC-169 no fija el número.
 */
export const MAX_PAGINAS = 50;

/** Resultado de recorrer una lista paginada: `parcial` es `true` si se cortó en el tope con páginas pendientes. */
export interface ListaRecorrida<T> {
  readonly items: T[];
  readonly parcial: boolean;
}

// shortcut: recorre todas las páginas hasta MAX_PAGINAS; si la lista llega a miles, paginar en la UI.
async function todasLasPaginas<T>(
  ruta: string,
  accessToken: string,
  parametros: Readonly<Record<string, string>> = {},
): Promise<ListaRecorrida<T>> {
  const items: T[] = [];
  let cursor: string | null = null;
  let paginas = 0;
  do {
    const query = new URLSearchParams(parametros);
    if (cursor) query.set('cursor', cursor);
    const texto = query.toString();
    const pagina: { items: T[]; cursor_siguiente: string | null } = await request(
      texto ? `${ruta}?${texto}` : ruta,
      { accessToken },
    );
    items.push(...pagina.items);
    paginas += 1;
    // Un cursor que se repite cortaría en bucle infinito; se trata como fin.
    cursor = pagina.cursor_siguiente === cursor ? null : pagina.cursor_siguiente;
  } while (cursor && paginas < MAX_PAGINAS);
  // Si salió por el tope con un cursor pendiente, la lista está incompleta.
  return { items, parcial: cursor !== null };
}

const rutaEnlace = (vehiculoId: string) =>
  `/vehiculos/${encodeURIComponent(vehiculoId)}/enlace-motive`;

/** Enlace vigente del vehículo con su historia. `404` si el vehículo no existe. */
export function obtenerEnlaceVehiculo(
  vehiculoId: string,
  accessToken: string,
): Promise<EnlaceMotiveVehiculo> {
  return request<EnlaceMotiveVehiculo>(rutaEnlace(vehiculoId), { accessToken });
}

/** Enlaza por primera vez (o tras una baja). `201` con el enlace vigente. */
export function crearEnlace(
  vehiculoId: string,
  entrada: EnlaceMotiveEntrada,
  accessToken: string,
): Promise<EnlaceMotive> {
  return request<EnlaceMotive>(rutaEnlace(vehiculoId), {
    method: 'POST',
    body: { vehicle_id: entrada.vehicle_id },
    accessToken,
  });
}

/** Cambia el vehículo de Motive de un vehículo que ya tiene enlace vigente. */
export function cambiarEnlace(
  vehiculoId: string,
  entrada: EnlaceMotiveEntrada,
  accessToken: string,
): Promise<EnlaceMotive> {
  return request<EnlaceMotive>(rutaEnlace(vehiculoId), {
    method: 'PUT',
    body: { vehicle_id: entrada.vehicle_id },
    accessToken,
  });
}

/** Quita el enlace vigente. `204` sin cuerpo. */
export function quitarEnlace(vehiculoId: string, accessToken: string): Promise<void> {
  return request<void>(rutaEnlace(vehiculoId), { method: 'DELETE', accessToken });
}

/** Todos los vehículos de Motive sin enlazar, con sus sugerencias. El orden lo decide la UI. */
export function listarSinEnlazar(
  accessToken: string,
): Promise<ListaRecorrida<VehiculoMotiveSinEnlazar>> {
  return todasLasPaginas<PaginaVehiculosMotiveSinEnlazar['items'][number]>(
    '/vehiculos-motive/sin-enlazar',
    accessToken,
  );
}

/** Enlaces vigentes (`solo_vigentes=true`), para saber qué vehículos del catálogo ya están enlazados. */
export function listarEnlacesVigentes(accessToken: string): Promise<ListaRecorrida<EnlaceMotive>> {
  return todasLasPaginas<PaginaEnlacesMotive['items'][number]>('/enlaces-motive', accessToken, {
    solo_vigentes: 'true',
  });
}
