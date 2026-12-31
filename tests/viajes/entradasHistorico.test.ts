/*
 * Armado de los puntos de la línea de tiempo del histórico: orden, mezcla de las tres fuentes,
 * duración de estadías abiertas sin «prolongada», estado de las incidencias y filtro por tipo.
 */
import { describe, expect, it, vi } from 'vitest';
import { createElement, Fragment, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import {
  armarEntradasHistorico,
  filtrarPorTipo,
  type EntradaHistorico,
} from '@/features/viajes/historico/entradasHistorico';
import type { EntradaBitacora, Estadia, Incidencia } from '@/lib/contracts/historicoViaje';

const AHORA = Date.parse('2026-10-29T12:00:00.000Z');

function nota(id: string, ts: string, texto = `Nota ${id}`): EntradaBitacora {
  return { id, viaje_id: 'VJ-1', texto, autor: 'Operador demo', ts };
}

function estadia(id: string, inicio: string, cierre: string | null): Estadia {
  return {
    id,
    viaje_id: 'VJ-1',
    motivo: 'descanso',
    eje_autorizacion: 'autorizada',
    inicio,
    cierre,
  };
}

function incidencia(
  id: string,
  abiertaEn: string,
  estado: Incidencia['estado'],
  resueltaEn: string | null = null,
): Incidencia {
  return {
    id,
    viaje_id: 'VJ-1',
    tipo_interno: 'falla_mecanica',
    estado,
    abierta_en: abiertaEn,
    resuelta_en: resueltaEn,
  };
}

/** Texto plano de un nodo de React, para comprobar lo que verá la persona. */
function texto(nodo: ReactNode): string {
  return renderToStaticMarkup(createElement(Fragment, null, nodo)).replace(/<[^>]+>/g, '');
}

function textoEntrada(entrada: EntradaHistorico): string {
  return [entrada.title, entrada.description, entrada.content].map(texto).join(' ');
}

const fuentes = {
  notas: [nota('BIT-1', '2026-10-29T08:00:00.000Z'), nota('BIT-2', '2026-10-29T11:00:00.000Z')],
  estadias: [estadia('EST-1', '2026-10-29T09:00:00.000Z', '2026-10-29T10:00:00.000Z')],
  incidencias: [incidencia('INC-1', '2026-10-29T10:30:00.000Z', 'en_atencion')],
};

describe('armarEntradasHistorico', () => {
  it('mezcla las tres fuentes en orden ascendente; invertido, el más reciente va primero', () => {
    const entradas = armarEntradasHistorico(fuentes, { ahora: AHORA });

    expect(entradas.map((e) => e.id)).toEqual([
      'nota:BIT-1',
      'estadia:EST-1',
      'incidencia:INC-1',
      'nota:BIT-2',
    ]);
    expect(entradas.map((e) => e.tipo)).toEqual(['nota', 'estadia', 'incidencia', 'nota']);
    // `Timeline` recibe `reverse`: el orden visible es el inverso del arreglo.
    expect([...entradas].reverse()[0]?.id).toBe('nota:BIT-2');
  });

  it('el orden no depende del orden en que llegan las listas, aun con marcas iguales', () => {
    const misma = '2026-10-29T10:00:00.000Z';
    const desordenadas = {
      notas: [nota('BIT-2', misma), nota('BIT-1', misma)],
      estadias: [estadia('EST-1', misma, null)],
      incidencias: [incidencia('INC-1', misma, 'resuelta')],
    };
    const ordenadas = {
      notas: [nota('BIT-1', misma), nota('BIT-2', misma)],
      estadias: desordenadas.estadias,
      incidencias: desordenadas.incidencias,
    };

    const a = armarEntradasHistorico(desordenadas, { ahora: AHORA }).map((e) => e.id);
    const b = armarEntradasHistorico(ordenadas, { ahora: AHORA }).map((e) => e.id);
    expect(a).toEqual(b);
    expect(a).toEqual(['nota:BIT-1', 'nota:BIT-2', 'estadia:EST-1', 'incidencia:INC-1']);
  });

  it('usa la marca del contrato en `dateTime` y la fecha es-MX en `timestamp`', () => {
    const [primera] = armarEntradasHistorico(
      { notas: [nota('BIT-1', '2026-10-29T08:00:00.000Z')], estadias: [], incidencias: [] },
      { ahora: AHORA },
    );
    expect(primera?.dateTime).toBe('2026-10-29T08:00:00.000Z');
    expect(primera?.timestamp).toMatch(/oct 2026/);
  });

  it('la nota muestra «Nota», el autor y el texto con sus saltos de línea', () => {
    const [entrada] = armarEntradasHistorico(
      {
        notas: [nota('BIT-1', '2026-10-29T08:00:00.000Z', 'Primera línea\nSegunda línea')],
        estadias: [],
        incidencias: [],
      },
      { ahora: AHORA },
    );
    expect(texto(entrada?.title)).toContain('Nota');
    expect(texto(entrada?.title)).toContain('Operador demo');
    expect(texto(entrada?.description)).toBe('Primera línea\nSegunda línea');
    expect(renderToStaticMarkup(createElement(Fragment, null, entrada?.description))).toContain(
      'pre-wrap',
    );
    expect(entrada?.status).toBe('completed');
  });

  it('la estadía abierta dice «En curso» con su duración y nunca «prolongada»', () => {
    const [entrada] = armarEntradasHistorico(
      // Doce horas abierta: la duración se muestra sin calificarla (DEC-038).
      {
        notas: [],
        estadias: [estadia('EST-1', '2026-10-29T00:00:00.000Z', null)],
        incidencias: [],
      },
      { ahora: AHORA },
    );
    const contenido = textoEntrada(entrada!);
    expect(texto(entrada?.description)).toBe('En curso: 12h 0m');
    expect(contenido).toContain('Descanso');
    expect(contenido).toContain('Autorizada');
    expect(contenido).not.toMatch(/prolongada/i);
    expect(entrada?.status).toBe('completed');
  });

  it('la estadía cerrada muestra cierre y duración derivada', () => {
    const [entrada] = armarEntradasHistorico(
      {
        notas: [],
        estadias: [estadia('EST-1', '2026-10-29T09:00:00.000Z', '2026-10-29T10:00:00.000Z')],
        incidencias: [],
      },
      { ahora: AHORA },
    );
    expect(texto(entrada?.description)).toMatch(/^Cierre: .+ · Duración: 1h 0m$/);
    expect(entrada?.status).toBe('completed');
  });

  it('«Cerrar» solo aparece en la estadía abierta y solo si se puede operar', () => {
    const estadias = [
      estadia('EST-1', '2026-10-29T09:00:00.000Z', '2026-10-29T10:00:00.000Z'),
      estadia('EST-2', '2026-10-29T11:00:00.000Z', null),
    ];
    const onCerrarEstadia = vi.fn();
    const conCapacidad = armarEntradasHistorico(
      { notas: [], estadias, incidencias: [] },
      { ahora: AHORA, onCerrarEstadia },
    );
    expect(conCapacidad.map((e) => texto(e.content))).toEqual(['', 'Cerrar']);

    const sinCapacidad = armarEntradasHistorico(
      { notas: [], estadias, incidencias: [] },
      { ahora: AHORA },
    );
    expect(sinCapacidad.every((e) => e.content === undefined)).toBe(true);
  });

  it('la incidencia en atención es `warning` y la resuelta `completed`, con su resolución', () => {
    const [enAtencion, resuelta] = armarEntradasHistorico(
      {
        notas: [],
        estadias: [],
        incidencias: [
          incidencia('INC-2', '2026-10-29T10:00:00.000Z', 'resuelta', '2026-10-29T11:00:00.000Z'),
          incidencia('INC-1', '2026-10-29T09:00:00.000Z', 'en_atencion'),
        ],
      },
      { ahora: AHORA },
    );

    expect(enAtencion?.status).toBe('warning');
    expect(texto(enAtencion?.title)).toContain('En atención');
    expect(texto(enAtencion?.title)).toContain('falla_mecanica');
    expect(enAtencion?.description).toBeUndefined();

    expect(resuelta?.status).toBe('completed');
    expect(texto(resuelta?.title)).toContain('Resuelta');
    expect(texto(resuelta?.description)).toMatch(/^Resuelta: .+oct 2026/);
  });

  it('no usa `current` en ningún punto ni `warning` en notas o estadías', () => {
    const entradas = armarEntradasHistorico(
      {
        notas: fuentes.notas,
        estadias: [estadia('EST-2', '2026-10-29T11:30:00.000Z', null)],
        incidencias: fuentes.incidencias,
      },
      { ahora: AHORA },
    );
    expect(entradas.some((e) => e.status === 'current')).toBe(false);
    expect(
      entradas.filter((e) => e.tipo !== 'incidencia').every((e) => e.status === 'completed'),
    ).toBe(true);
  });
});

describe('filtrarPorTipo', () => {
  const entradas = armarEntradasHistorico(fuentes, { ahora: AHORA });

  it.each(['nota', 'estadia', 'incidencia'] as const)('con «%s» deja solo ese tipo', (tipo) => {
    const filtradas = filtrarPorTipo(entradas, tipo);
    expect(filtradas.length).toBeGreaterThan(0);
    expect(filtradas.every((e) => e.tipo === tipo)).toBe(true);
  });

  it('sin tipo devuelve todas en el mismo orden', () => {
    expect(filtrarPorTipo(entradas, undefined).map((e) => e.id)).toEqual(entradas.map((e) => e.id));
  });
});
