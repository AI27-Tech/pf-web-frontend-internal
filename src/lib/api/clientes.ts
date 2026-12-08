/* Wrapper del catálogo de clientes proyectado por el BFF (tracer.20). */

import type { Cliente, PaginaClientes } from '@/lib/contracts/clientes';

import { request } from './client';

export interface ParamsListarClientes {
  readonly cursor?: string;
}

/**
 * Obtiene una página de clientes activos. Cualquier rol interno la consulta y el BFF no
 * filtra por alcance (DEC-152 #15, tracer.48): devuelve todos los activos.
 */
export async function listarClientes(
  params: ParamsListarClientes,
  accessToken: string,
  signal?: AbortSignal,
): Promise<PaginaClientes> {
  const query = params.cursor ? `?cursor=${encodeURIComponent(params.cursor)}` : '';
  return request<PaginaClientes>(`/clientes${query}`, {
    accessToken,
    ...(signal !== undefined ? { signal } : {}),
  });
}

/** Consume todas las páginas para poblar el selector sin exponer cursores en la UI. */
export async function listarTodosClientes(
  accessToken: string,
  signal?: AbortSignal,
): Promise<Cliente[]> {
  const clientes: Cliente[] = [];
  let cursor: string | undefined;

  do {
    const pagina = await listarClientes(cursor ? { cursor } : {}, accessToken, signal);
    clientes.push(...pagina.items);
    const siguiente = pagina.cursor_siguiente ?? undefined;
    if (siguiente === cursor) break;
    cursor = siguiente;
  } while (cursor);

  return clientes;
}
