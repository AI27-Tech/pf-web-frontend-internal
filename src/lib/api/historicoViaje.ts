import type {
  CierreEstadiaEntrada,
  EntradaBitacora,
  EntradaBitacoraEntrada,
  Estadia,
  EstadiaEntrada,
  Incidencia,
  IncidenciaEntrada,
  PaginaBitacora,
  PaginaEstadias,
  PaginaIncidencias,
  ResolucionIncidenciaEntrada,
} from '../contracts/historicoViaje';
import { request } from './client';
import { ApiError } from './errors';

/** Códigos contractuales de conflictos del histórico del viaje. */
export type ConflictoCodigoHistorico = 'condicion_ya_abierta' | 'estadia_ya_cerrada';

/** Error cuando ya existe una condición abierta del mismo tipo. */
export class ErrorCondicionYaAbierta extends ApiError {
  override readonly codigo = 'condicion_ya_abierta' as const;

  constructor() {
    super(
      'conflicto',
      'Ya existe una condición abierta para este viaje.',
      409,
      'condicion_ya_abierta',
    );
    this.name = 'ErrorCondicionYaAbierta';
  }
}

/** Error cuando se intenta cerrar una estadía que ya estaba cerrada. */
export class ErrorEstadiaYaCerrada extends ApiError {
  override readonly codigo = 'estadia_ya_cerrada' as const;

  constructor() {
    super('conflicto', 'La estadía ya está cerrada.', 409, 'estadia_ya_cerrada');
    this.name = 'ErrorEstadiaYaCerrada';
  }
}

/**
 * Error cuando el cierre de una estadía responde 404: la estadía ya estaba cerrada o no
 * existe en el viaje. Conserva la clase `noEncontrado` y el `codigo` recibido.
 */
export class ErrorEstadiaNoDisponible extends ApiError {
  constructor(codigo?: string) {
    super('noEncontrado', 'La estadía ya estaba cerrada o no existe.', 404, codigo);
    this.name = 'ErrorEstadiaNoDisponible';
  }
}

/**
 * Error cuando la resolución de una incidencia responde 404: la incidencia ya estaba
 * resuelta o no existe en el viaje. Conserva la clase `noEncontrado` y el `codigo` recibido.
 */
export class ErrorIncidenciaNoDisponible extends ApiError {
  constructor(codigo?: string) {
    super('noEncontrado', 'La incidencia ya fue resuelta o no existe.', 404, codigo);
    this.name = 'ErrorIncidenciaNoDisponible';
  }
}

/** Error cuando el rol autenticado no puede ejecutar la corrección solicitada. */
export class ErrorAutorizacionInsuficiente extends ApiError {
  constructor() {
    super('prohibido', 'No tienes autorización suficiente para esta acción.', 403);
    this.name = 'ErrorAutorizacionInsuficiente';
  }
}

/** Traduce el 403 común a todas las escrituras del histórico; el resto sigue igual. */
function clasificarProhibido(error: unknown): void {
  if (error instanceof ApiError && error.status === 403) {
    throw new ErrorAutorizacionInsuficiente();
  }
}

/** Lista una página de entradas append-only de la bitácora. */
export function listarBitacora(
  id: string,
  accessToken: string,
  cursor?: string,
): Promise<PaginaBitacora> {
  const query = cursor === undefined ? '' : `?cursor=${encodeURIComponent(cursor)}`;
  return request<PaginaBitacora>(`/viajes/${id}/bitacora${query}`, { accessToken });
}

/** Registra una entrada append-only en la bitácora del viaje. */
export async function registrarEntradaBitacora(
  id: string,
  entrada: EntradaBitacoraEntrada,
  accessToken: string,
): Promise<EntradaBitacora> {
  try {
    return await request<EntradaBitacora>(`/viajes/${id}/bitacora`, {
      method: 'POST',
      body: entrada,
      accessToken,
    });
  } catch (error) {
    clasificarProhibido(error);
    throw error;
  }
}

/** Lista una página de incidencias del viaje (append-only, en_atencion y resuelta). */
export function listarIncidencias(
  id: string,
  accessToken: string,
  cursor?: string,
): Promise<PaginaIncidencias> {
  const query = cursor === undefined ? '' : `?cursor=${encodeURIComponent(cursor)}`;
  return request<PaginaIncidencias>(`/viajes/${id}/incidencias${query}`, { accessToken });
}

/** Abre una incidencia operativa del viaje. */
export async function abrirIncidencia(
  id: string,
  entrada: IncidenciaEntrada,
  accessToken: string,
): Promise<Incidencia> {
  try {
    return await request<Incidencia>(`/viajes/${id}/incidencias`, {
      method: 'POST',
      body: entrada,
      accessToken,
    });
  } catch (error) {
    clasificarProhibido(error);
    // BRECHA-CONTRATO: el contrato (bff.yaml, abrirIncidencia 409) documenta `codigo`
    // `condicion_ya_abierta`, pero operacion (rama pf-op-m, internal/viajes/incidencia.go,
    // AbrirIncidencia) responde el `conflicto` genérico de la plataforma. El único 409
    // documentado de esta operación es la condición ya abierta, así que todo 409 se lee así.
    if (error instanceof ApiError && error.status === 409) throw new ErrorCondicionYaAbierta();
    throw error;
  }
}

/** Resuelve una incidencia abierta del viaje. */
export async function resolverIncidencia(
  id: string,
  incidenciaId: string,
  entrada: ResolucionIncidenciaEntrada,
  accessToken: string,
): Promise<Incidencia> {
  try {
    return await request<Incidencia>(`/viajes/${id}/incidencias/${incidenciaId}`, {
      method: 'PATCH',
      body: entrada,
      accessToken,
    });
  } catch (error) {
    clasificarProhibido(error);
    // BRECHA-CONTRATO: operacion (rama pf-op-m, internal/viajes/incidencia.go,
    // ResolverIncidencia) responde 404 cuando la incidencia ya estaba resuelta (el UPDATE
    // solo toca condiciones abiertas). El contrato solo da a entender el 404 de recurso
    // inexistente; aquí ambos casos se presentan como "ya resuelta o no existe".
    if (error instanceof ApiError && error.status === 404) {
      throw new ErrorIncidenciaNoDisponible(error.codigo);
    }
    throw error;
  }
}

/** Lista una página de estadías del viaje. */
export function listarEstadias(
  id: string,
  accessToken: string,
  cursor?: string,
): Promise<PaginaEstadias> {
  const query = cursor === undefined ? '' : `?cursor=${encodeURIComponent(cursor)}`;
  return request<PaginaEstadias>(`/viajes/${id}/estadias${query}`, { accessToken });
}

/** Abre una estadía con los catálogos contractuales de motivo y autorización. */
export async function abrirEstadia(
  id: string,
  entrada: EstadiaEntrada,
  accessToken: string,
): Promise<Estadia> {
  try {
    return await request<Estadia>(`/viajes/${id}/estadias`, {
      method: 'POST',
      body: entrada,
      accessToken,
    });
  } catch (error) {
    clasificarProhibido(error);
    throw error;
  }
}

/** Cierra una estadía enviando el cuerpo vacío requerido por el contrato. */
export async function cerrarEstadia(
  id: string,
  estadiaId: string,
  accessToken: string,
): Promise<Estadia> {
  try {
    return await request<Estadia>(`/viajes/${id}/estadias/${estadiaId}`, {
      method: 'PATCH',
      body: {} satisfies CierreEstadiaEntrada,
      accessToken,
    });
  } catch (error) {
    clasificarProhibido(error);
    if (
      error instanceof ApiError &&
      error.status === 409 &&
      error.codigo === 'estadia_ya_cerrada'
    ) {
      throw new ErrorEstadiaYaCerrada();
    }
    // BRECHA-CONTRATO: el contrato (bff.yaml, cerrarEstadia) responde 409
    // `estadia_ya_cerrada` a una estadía ya cerrada, pero operacion (rama pf-op-m,
    // internal/viajes/estadia.go, CerrarEstadia) responde 404 (el UPDATE solo toca
    // estadías abiertas). Se presentan igual "ya cerrada o no existe".
    if (error instanceof ApiError && error.status === 404) {
      throw new ErrorEstadiaNoDisponible(error.codigo);
    }
    throw error;
  }
}
