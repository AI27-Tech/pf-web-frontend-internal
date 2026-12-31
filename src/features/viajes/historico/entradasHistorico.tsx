/*
 * Armado de los puntos de la línea de tiempo del histórico: notas, estadías e incidencias
 * mezcladas en un solo arreglo, de la más antigua a la más reciente. La vista pasa `reverse`
 * a `Timeline` para mostrar primero la más reciente.
 */
import { Badge, Button, Inline } from '@ai27-tech/ui';
import type { TimelineItemData } from '@ai27-tech/ui';

import { formatearFechaHora } from '@/lib/fechas';
import type { EntradaBitacora, Estadia, Incidencia } from '@/lib/contracts/historicoViaje';

import { duracionEstadia } from './duracionEstadia';
import { ETIQUETA_EJE, ETIQUETA_MOTIVO } from './etiquetas';
import { formatearDuracion, VARIANTE_EJE } from './presentacion';

export type TipoEntradaHistorico = 'nota' | 'estadia' | 'incidencia';

export interface EntradaHistorico extends TimelineItemData {
  readonly tipo: TipoEntradaHistorico;
}

export interface FuentesHistorico {
  readonly notas: readonly EntradaBitacora[];
  readonly estadias: readonly Estadia[];
  readonly incidencias: readonly Incidencia[];
}

export interface OpcionesEntradas {
  /** Momento actual en ms; alimenta la duración de las estadías abiertas. */
  readonly ahora: number;
  /** Solo lo recibe quien puede operar estadías: sin él no hay botón «Cerrar». */
  readonly onCerrarEstadia?: ((estadia: Estadia) => void) | undefined;
}

// Desempate fijo para marcas iguales: el orden no depende de cómo llegan las listas.
const RANGO_TIPO: Record<TipoEntradaHistorico, number> = { nota: 0, estadia: 1, incidencia: 2 };

interface EntradaConMarca {
  readonly entrada: EntradaHistorico;
  readonly marca: number;
  readonly idFuente: string;
}

function marcaDe(valor: string): number {
  const ms = Date.parse(valor);
  return Number.isNaN(ms) ? Number.NEGATIVE_INFINITY : ms;
}

function comparar(a: EntradaConMarca, b: EntradaConMarca): number {
  if (a.marca !== b.marca) return a.marca < b.marca ? -1 : 1;
  const porTipo = RANGO_TIPO[a.entrada.tipo] - RANGO_TIPO[b.entrada.tipo];
  if (porTipo !== 0) return porTipo;
  return a.idFuente < b.idFuente ? -1 : a.idFuente > b.idFuente ? 1 : 0;
}

function entradaNota(nota: EntradaBitacora): EntradaHistorico {
  return {
    id: `nota:${nota.id}`,
    tipo: 'nota',
    status: 'completed',
    title: (
      <Inline as="span" gap={2} align="center">
        <Badge variant="neutral" appearance="outline">
          Nota
        </Badge>
        <span>{nota.autor}</span>
      </Inline>
    ),
    description: (
      <span style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{nota.texto}</span>
    ),
    timestamp: formatearFechaHora(nota.ts),
    dateTime: nota.ts,
  };
}

function entradaEstadia(estadia: Estadia, opciones: OpcionesEntradas): EntradaHistorico {
  const abierta = estadia.cierre === null || estadia.cierre === undefined;
  const descripcion = abierta
    ? `En curso: ${formatearDuracion(duracionEstadia(estadia, opciones.ahora))}`
    : `Cierre: ${formatearFechaHora(estadia.cierre)} · Duración: ${formatearDuracion(duracionEstadia(estadia))}`;
  const { onCerrarEstadia } = opciones;
  return {
    id: `estadia:${estadia.id}`,
    tipo: 'estadia',
    status: 'completed',
    title: (
      <Inline as="span" gap={2} align="center">
        <Badge variant="info" appearance="outline">
          Estadía
        </Badge>
        <span>{ETIQUETA_MOTIVO[estadia.motivo]}</span>
        <Badge variant={VARIANTE_EJE[estadia.eje_autorizacion]}>
          {ETIQUETA_EJE[estadia.eje_autorizacion]}
        </Badge>
      </Inline>
    ),
    description: descripcion,
    timestamp: formatearFechaHora(estadia.inicio),
    dateTime: estadia.inicio,
    content:
      abierta && onCerrarEstadia ? (
        <Button
          variant="secondary"
          size="sm"
          type="button"
          onClick={() => onCerrarEstadia(estadia)}
        >
          Cerrar
        </Button>
      ) : undefined,
  };
}

function entradaIncidencia(incidencia: Incidencia): EntradaHistorico {
  const resuelta = incidencia.estado === 'resuelta';
  return {
    id: `incidencia:${incidencia.id}`,
    tipo: 'incidencia',
    status: resuelta ? 'completed' : 'warning',
    title: (
      <Inline as="span" gap={2} align="center">
        <Badge variant="secondary" appearance="outline">
          Incidencia
        </Badge>
        <span>{incidencia.tipo_interno}</span>
        <Badge variant={resuelta ? 'neutral' : 'warning'}>
          {resuelta ? 'Resuelta' : 'En atención'}
        </Badge>
      </Inline>
    ),
    description:
      resuelta && incidencia.resuelta_en
        ? `Resuelta: ${formatearFechaHora(incidencia.resuelta_en)}`
        : undefined,
    timestamp: formatearFechaHora(incidencia.abierta_en),
    dateTime: incidencia.abierta_en,
  };
}

/** Puntos de la línea de tiempo en orden ascendente por marca de tiempo. */
export function armarEntradasHistorico(
  fuentes: FuentesHistorico,
  opciones: OpcionesEntradas,
): EntradaHistorico[] {
  const conMarca: EntradaConMarca[] = [
    ...fuentes.notas.map((nota) => ({
      entrada: entradaNota(nota),
      marca: marcaDe(nota.ts),
      idFuente: nota.id,
    })),
    ...fuentes.estadias.map((estadia) => ({
      entrada: entradaEstadia(estadia, opciones),
      marca: marcaDe(estadia.inicio),
      idFuente: estadia.id,
    })),
    ...fuentes.incidencias.map((incidencia) => ({
      entrada: entradaIncidencia(incidencia),
      marca: marcaDe(incidencia.abierta_en),
      idFuente: incidencia.id,
    })),
  ];
  return conMarca.sort(comparar).map(({ entrada }) => entrada);
}

/** Sin tipo, devuelve todas las entradas. */
export function filtrarPorTipo(
  entradas: readonly EntradaHistorico[],
  tipo: TipoEntradaHistorico | undefined,
): EntradaHistorico[] {
  return tipo ? entradas.filter((entrada) => entrada.tipo === tipo) : [...entradas];
}
