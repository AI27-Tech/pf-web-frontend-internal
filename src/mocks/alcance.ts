/*
 * Alcance por cliente en los handlers mock: lo que cada rol puede ver.
 *
 * Emula la frontera del `bff`: quien no tiene la capacidad recibe `403` y quien la tiene
 * pero pide un viaje de un cliente fuera de su alcance recibe `404` (el servidor no revela
 * que existe). El alcance sale del directorio (`directorio.ts`), no de una lista por rol,
 * así que cambia cuando el Jefe Operativo o el Administrador reasignan clientes.
 *
 * Como en `autorizarMock`, una petición con token no decodificable pasa sin restricción:
 * lo usan las pruebas que llaman con un token de mentira. Un token decodificable siempre se
 * evalúa.
 */
import { HttpResponse } from 'msw';

import { decodificarClaims, rolValido } from '@/lib/contracts/jwt';
import type { Rol } from '@/lib/contracts';
import type { Capacidad } from '@/lib/permisos';
import { obtenerAlmacen, type RegistroViaje } from './almacen-viajes';
import { autorizarMock } from './autorizacion';
import { buscarSujetoPorSub, clientesVisiblesPara } from './directorio';

/** Quién hace la petición, según los claims del token. Ambos `null` si no se decodifica. */
export interface Solicitante {
  readonly rol: Rol | null;
  readonly sub: string | null;
}

export function solicitanteDe(request: Request): Solicitante {
  const token = request.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '';
  const claims = decodificarClaims(token);
  if (!claims) return { rol: null, sub: null };
  return { rol: rolValido(claims), sub: claims.sub };
}

/**
 * Clientes cuyos datos puede ver quien hace la petición. `null` = sin restricción
 * (Jefe Operativo, Administrador, roles sin alcance por cliente o token no decodificable).
 */
export function clientesDelSolicitante(request: Request): readonly string[] | null {
  const { rol, sub } = solicitanteDe(request);
  return clientesVisiblesPara(rol, sub);
}

/** `true` si el cliente entra en el alcance. Sin restricción, todo entra. */
export function clienteEnAlcance(
  clienteId: string | null | undefined,
  clientes: readonly string[] | null,
): boolean {
  if (clientes === null) return true;
  return clienteId !== null && clienteId !== undefined && clientes.includes(clienteId);
}

/** `true` si el viaje del registro está en el alcance del solicitante. */
export function viajeEnAlcance(registro: RegistroViaje, request: Request): boolean {
  return clienteEnAlcance(registro.detalle.viaje.cliente_id, clientesDelSolicitante(request));
}

export function viajeNoEncontrado(): Response {
  return HttpResponse.json(
    { codigo: 'no_encontrado', mensaje: 'Viaje no encontrado' },
    { status: 404 },
  );
}

/**
 * Guarda de una operación sobre un viaje: capacidad del rol (`403`) y existencia y alcance
 * del viaje (`404`). Devuelve la respuesta de rechazo, o `null` si la operación puede seguir.
 */
export function denegarAccesoViaje(
  request: Request,
  viajeId: string,
  capacidad: Capacidad,
): Response | null {
  const denegado = autorizarMock(request, capacidad, { permitirSinToken: true });
  if (denegado) return denegado;
  const registro = obtenerAlmacen().viajes[viajeId];
  if (!registro || !viajeEnAlcance(registro, request)) return viajeNoEncontrado();
  return null;
}

/** Ids de los viajes del almacén que el solicitante puede ver. */
export function idsViajesVisibles(request: Request): ReadonlySet<string> {
  const clientes = clientesDelSolicitante(request);
  return new Set(
    Object.values(obtenerAlmacen().viajes)
      .filter((registro) => clienteEnAlcance(registro.detalle.viaje.cliente_id, clientes))
      .map((registro) => registro.detalle.viaje.id),
  );
}

/**
 * Nombre con el que firma el solicitante lo que registra (bitácora, auditoría): el de su
 * usuario en el directorio, o el rol si el token no está en él.
 */
export function autorDeSolicitud(request: Request): string {
  const { rol, sub } = solicitanteDe(request);
  const sujeto = sub === null ? undefined : buscarSujetoPorSub(sub);
  return sujeto?.nombre ?? sujeto?.identificador_usuario ?? rol ?? 'Operador demo';
}
