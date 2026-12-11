/*
 * Contrato del enlace de vehículos de Motive en `/catalogos` (E2-T12, DEC-163, E5-HU-039).
 *
 * Generado desde el `bff` de tracer.55. El enlace une un vehículo del catálogo con un
 * `vehicle_id` de Motive. No se declara ningún tipo de wire a mano.
 */
import type { components } from '@ai27-tech/contracts/openapi/bff';
type Schemas = components['schemas'];
export type EnlaceMotive = Schemas['EnlaceMotive'];
export type EnlaceMotiveEntrada = Schemas['EnlaceMotiveEntrada'];
export type EnlaceMotiveVehiculo = Schemas['EnlaceMotiveVehiculo'];
export type SugerenciaEnlaceMotive = Schemas['SugerenciaEnlaceMotive'];
export type VehiculoMotiveSinEnlazar = Schemas['VehiculoMotiveSinEnlazar'];
export type PaginaVehiculosMotiveSinEnlazar = Schemas['PaginaVehiculosMotiveSinEnlazar'];
export type PaginaEnlacesMotive = Schemas['PaginaEnlacesMotive'];
