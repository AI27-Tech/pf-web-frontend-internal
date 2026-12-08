/* Contratos del selector de clientes, generados desde el BFF tracer.20. */

import type { components } from '@ai27-tech/contracts/openapi/bff';

type Schemas = components['schemas'];

/**
 * Cliente activo del catálogo. Cualquier rol interno lista todos los activos, sin filtro
 * por alcance (DEC-152 #15, tracer.48).
 */
export type Cliente = Schemas['Cliente'];

/** Página cursorada de clientes seleccionables. */
export type PaginaClientes = Schemas['PaginaClientes'];
