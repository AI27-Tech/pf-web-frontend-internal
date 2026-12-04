/*
 * Contratos de la posición de la escolta (corte C de DEC-159, tracer.51).
 *
 * Alias estables sobre los tipos generados de `@ai27-tech/contracts`.
 */

import type { components } from '@ai27-tech/contracts/openapi/bff';

type Schemas = components['schemas'];

/** Respuesta de `listarPosicionesViaje`: una posición por unidad de la escolta. */
export type PosicionesViaje = Schemas['PosicionesViaje'];

/** Última posición de una unidad. `rumbo` y `velocidad` en `0` son valores reales. */
export type PosicionUnidad = Schemas['PosicionUnidad'];
