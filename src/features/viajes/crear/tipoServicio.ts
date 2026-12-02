/*
 * Tipo de servicio del viaje (`tipo_servicio`). El alta de Operación ofrece dos códigos
 * fijos; el detalle los muestra con la misma etiqueta. Un código que no está aquí (por
 * ejemplo, uno nuevo del catálogo del cliente) se muestra tal cual.
 */

export type TipoServicio = 'local' | 'foraneo';

export const OPCIONES_TIPO_SERVICIO: readonly {
  readonly value: TipoServicio;
  readonly label: string;
}[] = [
  { value: 'local', label: 'Local' },
  { value: 'foraneo', label: 'Foráneo' },
];

/** Etiqueta de un código de `tipo_servicio`; sin código, `undefined`. */
export function etiquetaTipoServicio(codigo: string | null | undefined): string | undefined {
  if (!codigo) return undefined;
  return OPCIONES_TIPO_SERVICIO.find((opcion) => opcion.value === codigo)?.label ?? codigo;
}
