/*
 * Marcas del mapa del dashboard: una por unidad de la escolta de cada viaje en curso, ligada al
 * número de su viaje. Función pura: no lee nada de la red ni del estado de la pantalla.
 *
 * - Sin viaje abierto, cada punto muestra su ficha de una línea (`VJ-1001 · P-101`).
 * - Con un viaje abierto, solo sus puntos traen la ficha completa (Escolta, Posición y Tracto) y
 *   el botón de mostrar u ocultar; los puntos de los demás viajes siguen con su línea.
 * - La dirección de una unidad es un dato sensible (DEC-165 #5): solo se pinta, no se registra.
 */
import type { MarcaUnidad, SeccionMarca } from '@/features/viajes/posiciones/MapaPosiciones';
import {
  ETIQUETA_ULTIMA_CONOCIDA,
  textoMovimiento,
  textoRumbo,
  textoVelocidad,
} from '@/features/viajes/posiciones/formatoPosicion';
import { textoHoraPosicion } from '@/features/viajes/posiciones/textoHoraPosicion';
import type { PosicionesDeViaje } from '@/features/viajes/posiciones/usePosicionesViajes';
import { custodiosLegibles } from '@/features/viajes/unidadLegible';

const VACIO = '—';

/** El tracto cuenta como informado si algún campo trae texto. */
export function tractoInformado(tracto: Record<string, unknown> | null): boolean {
  return Object.values(tracto ?? {}).some((valor) => String(valor ?? '').trim().length > 0);
}

export interface OpcionesMarcas {
  /** Viaje abierto en los paneles, o `null`. */
  readonly seleccionado: string | null;
  /** La ficha del viaje abierto se ve completa. */
  readonly fichaExpandida: boolean;
  /** Tracto del viaje abierto, de su ficha técnica. */
  readonly tracto: Record<string, unknown> | null;
  /** La ficha técnica del viaje abierto aún se está leyendo. */
  readonly tractoCargando: boolean;
}

export interface MarcasDelMapa {
  readonly marcas: MarcaUnidad[];
  /** Viaje al que pertenece cada unidad del mapa: el clic en un punto abre ese viaje. */
  readonly viajePorUnidad: ReadonlyMap<string, string>;
  /** Primera unidad de cada viaje con posición: sobre ella se acerca el mapa al abrirlo. */
  readonly primeraUnidadPorViaje: ReadonlyMap<string, string>;
}

export function construirMarcas(
  viajes: readonly PosicionesDeViaje[],
  { seleccionado, fichaExpandida, tracto, tractoCargando }: OpcionesMarcas,
): MarcasDelMapa {
  const marcas: MarcaUnidad[] = [];
  const viajePorUnidad = new Map<string, string>();
  const primeraUnidadPorViaje = new Map<string, string>();

  for (const viaje of viajes) {
    const unidades = new Map(viaje.escolta.map((u) => [u.id, u]));
    const abierto = viaje.viajeId === seleccionado;

    for (const p of viaje.posiciones) {
      const unidad = unidades.get(p.unidad_id);
      viajePorUnidad.set(p.unidad_id, viaje.viajeId);
      if (!primeraUnidadPorViaje.has(viaje.viajeId)) {
        primeraUnidadPorViaje.set(viaje.viajeId, p.unidad_id);
      }

      // Líneas extra del resumen: posición vieja (503) y unidad sin señal (DEC-165, PR #42 y #56).
      const sinSenal = p.movimiento === 'sin_senal';
      const avisos = [
        ...(viaje.ultimaConocida ? [{ etiqueta: '', valor: ETIQUETA_ULTIMA_CONOCIDA }] : []),
        ...(sinSenal
          ? [{ etiqueta: '', valor: textoMovimiento('sin_senal', p.located_at) ?? '' }]
          : []),
      ];
      const resumen: SeccionMarca | undefined = unidad
        ? {
            titulo: 'Escolta',
            filas: [
              { etiqueta: 'Viaje', valor: viaje.viajeId },
              { etiqueta: 'Unidad', valor: unidad.vehiculo?.economico || unidad.vehiculo_id },
              ...avisos,
            ],
          }
        : undefined;

      const estado = sinSenal ? null : textoMovimiento(p.movimiento, p.located_at);
      const posicion: SeccionMarca = {
        titulo: 'Posición',
        filas: [
          ...(estado ? [{ etiqueta: 'Estado', valor: estado }] : []),
          { etiqueta: 'Reporte', valor: textoHoraPosicion(p.located_at) },
          { etiqueta: 'Velocidad', valor: textoVelocidad(p.velocidad) },
          { etiqueta: 'Rumbo', valor: textoRumbo(p.rumbo) },
          ...(p.direccion ? [{ etiqueta: 'Dirección', valor: p.direccion }] : []),
        ],
      };

      const completa = abierto && fichaExpandida;
      const secciones: SeccionMarca[] | undefined = !resumen
        ? undefined
        : completa
          ? [
              {
                ...resumen,
                filas: [
                  ...resumen.filas,
                  ...(unidad && unidad.custodios_ids.length > 0
                    ? custodiosLegibles(unidad)
                        .split(', ')
                        .map((nombre) => ({ etiqueta: 'Custodio', valor: nombre }))
                    : [{ etiqueta: 'Custodio', valor: VACIO }]),
                ],
              },
              posicion,
              {
                titulo: 'Tracto',
                filas: tractoInformado(tracto)
                  ? [
                      { etiqueta: 'Placas', valor: String(tracto?.['placas'] || VACIO) },
                      { etiqueta: 'Económico', valor: String(tracto?.['economico'] || VACIO) },
                      { etiqueta: 'Marca', valor: String(tracto?.['marca'] || VACIO) },
                      { etiqueta: 'Modelo', valor: String(tracto?.['modelo'] || VACIO) },
                      { etiqueta: 'Color', valor: String(tracto?.['color'] || VACIO) },
                    ]
                  : [
                      {
                        etiqueta: '',
                        valor: tractoCargando ? 'Cargando…' : 'Sin tracto informado.',
                      },
                    ],
              },
            ]
          : // Ficha compacta: una línea y, si viene, la dirección debajo (decisión del Lead, PR #60).
            [{ ...resumen, titulo: '', enLinea: true, ...(p.direccion && { nota: p.direccion }) }];

      marcas.push({
        unidadId: p.unidad_id,
        // Con la escolta conocida, el punto se rotula con el número de su viaje.
        etiqueta: unidad ? viaje.viajeId : p.unidad_id,
        lat: p.lat,
        lon: p.lon,
        ultimaConocida: viaje.ultimaConocida,
        ...(sinSenal && { sinSenal }),
        ...(secciones && { secciones }),
        ...(secciones && abierto && { alternable: { expandida: fichaExpandida } }),
      });
    }
  }
  return { marcas, viajePorUnidad, primeraUnidadPorViaje };
}
