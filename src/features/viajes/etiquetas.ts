/*
 * Etiquetas legibles y color de los tokens del viaje que el panel muestra al usuario:
 * condición y tipo de unidad. El estado del viaje tiene su propio mapa (`nombreEstado` y
 * `badgeDeEstado`). Un token que el mapa no conoce se muestra tal cual y con `neutral`: un valor
 * nuevo del `bff` no rompe la pantalla.
 *
 * Los colores son una propuesta de trabajo, pendiente de confirmar con Producto.
 */
import type { BadgeVariant } from '@ai27-tech/ui';
import { CondicionViaje } from '@/lib/contracts/viajes';

/** Texto de cada condición. `Record` obliga a cubrir todo el enum `CondicionViaje`. */
export const ETIQUETA_CONDICION: Readonly<Record<CondicionViaje, string>> = {
  [CondicionViaje.Incidencia]: 'Incidencia',
  [CondicionViaje.SinSenal]: 'Sin señal',
};

/**
 * Variante de `Badge` por condición. P15: la condición NUNCA sustituye al estado; esto solo
 * elige su presentación visual.
 */
export const VARIANTE_CONDICION: Readonly<Record<CondicionViaje, BadgeVariant>> = {
  [CondicionViaje.Incidencia]: 'alert',
  [CondicionViaje.SinSenal]: 'warning',
};

const tiene = (mapa: object, token: string) => Object.prototype.hasOwnProperty.call(mapa, token);

export function etiquetaCondicion(token: string): string {
  return tiene(ETIQUETA_CONDICION, token) ? ETIQUETA_CONDICION[token as CondicionViaje] : token;
}

export function varianteCondicion(token: string): BadgeVariant {
  return tiene(VARIANTE_CONDICION, token) ? VARIANTE_CONDICION[token as CondicionViaje] : 'neutral';
}

/** Tipo de unidad de escolta (`patrulla` | `moto`, derivado del vehículo, ADR 31). */
export const TIPOS_UNIDAD = ['patrulla', 'moto'] as const;
export type TipoUnidad = (typeof TIPOS_UNIDAD)[number];

export const ETIQUETA_TIPO_UNIDAD: Readonly<Record<TipoUnidad, string>> = {
  patrulla: 'Patrulla',
  moto: 'Moto',
};

export function etiquetaTipoUnidad(tipo: string): string {
  return tiene(ETIQUETA_TIPO_UNIDAD, tipo) ? ETIQUETA_TIPO_UNIDAD[tipo as TipoUnidad] : tipo;
}
