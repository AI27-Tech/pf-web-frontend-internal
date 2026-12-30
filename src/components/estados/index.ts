/*
 * Estados de pantalla compartidos: carga, vacío, error, sin permiso y no encontrado.
 * `SinPermiso` ya existía en `components/permisos` y se reexporta para tener un solo.
 */
export { EstadoCarga } from './EstadoCarga';
export { EstadoVacio } from './EstadoVacio';
export { EstadoError } from './EstadoError';
export { NoEncontrado } from './NoEncontrado';
export { TarjetaEstado } from './TarjetaEstado';
export { SinPermiso } from '@/components/permisos/SinPermiso';
