/*
 * Línea de tiempo del histórico: filtro por tipo, incidencias abiertas y un solo `Timeline`
 * con notas, estadías e incidencias, el más reciente primero. Cada fuente carga y falla por
 * separado: el error de una no oculta las otras dos.
 */
import { useState, type ReactNode } from 'react';

import { Badge, Button, FilterBar, Inline, Section, Stack, Timeline } from '@ai27-tech/ui';
import type { FilterDefinition } from '@ai27-tech/ui';

import { EstadoError, EstadoVacio } from '@/components/estados';
import { formatearFechaHora } from '@/lib/fechas';
import type { Estadia, Incidencia } from '@/lib/contracts/historicoViaje';

import {
  armarEntradasHistorico,
  filtrarPorTipo,
  type TipoEntradaHistorico,
} from './entradasHistorico';
import type { HistoricoVm } from './tiposSeccion';
import { useAhora } from './useAhora';

const ETIQUETA_TIPO: Record<TipoEntradaHistorico, string> = {
  nota: 'Notas',
  estadia: 'Estadías',
  incidencia: 'Incidencias',
};

const filtroTipo: FilterDefinition = {
  key: 'tipo',
  label: 'Tipo',
  placeholder: 'Todos los tipos',
  options: (Object.keys(ETIQUETA_TIPO) as TipoEntradaHistorico[]).map((tipo) => ({
    label: ETIQUETA_TIPO[tipo],
    value: tipo,
  })),
};

function esTipo(valor: string): valor is TipoEntradaHistorico {
  return valor in ETIQUETA_TIPO;
}

export interface LineaDeTiempoHistoricoProps {
  readonly bitacora: HistoricoVm['bitacora'];
  readonly estadias: HistoricoVm['estadias'];
  readonly incidencias: HistoricoVm['incidencias'];
  /** Solo con `viaje.estadia.operar`: las estadías abiertas ofrecen «Cerrar». */
  readonly onCerrarEstadia?: ((estadia: Estadia) => void) | undefined;
  /** Solo con `viaje.incidencia.resolver`: las incidencias abiertas ofrecen «Resolver incidencia». */
  readonly onResolverIncidencia?: ((incidencia: Incidencia) => void) | undefined;
  /** Acciones del rol dentro del vacío; las mismas que la barra de acciones. */
  readonly accionesVacio?: ReactNode | undefined;
}

export function LineaDeTiempoHistorico({
  bitacora,
  estadias,
  incidencias,
  onCerrarEstadia,
  onResolverIncidencia,
  accionesVacio,
}: LineaDeTiempoHistoricoProps) {
  const ahora = useAhora(60_000);
  const [tipo, setTipo] = useState<TipoEntradaHistorico | undefined>(undefined);

  const cargando = bitacora.cargando || estadias.cargando || incidencias.cargando;
  const entradas = armarEntradasHistorico(
    {
      notas: bitacora.datos?.items ?? [],
      estadias: estadias.datos?.items ?? [],
      incidencias: incidencias.datos?.items ?? [],
    },
    { ahora, onCerrarEstadia },
  );
  const visibles = filtrarPorTipo(entradas, tipo);
  const enAtencion = (incidencias.datos?.items ?? []).filter((i) => i.estado === 'en_atencion');

  const errores = [
    { estado: bitacora, mensaje: 'No se pudo cargar la bitácora.' },
    { estado: estadias, mensaje: 'No se pudieron cargar las estadías.' },
    { estado: incidencias, mensaje: 'No se pudieron cargar las incidencias.' },
  ].filter(({ estado }) => estado.error !== null);
  // Sin entradas y con una fuente caída, «Aún no hay registros» sería falso: basta el error.
  const ocultarLinea = !cargando && entradas.length === 0 && errores.length > 0;

  const limpiarFiltro = () => setTipo(undefined);

  return (
    <Stack gap={4}>
      <FilterBar
        filters={[filtroTipo]}
        filterValues={{ tipo: tipo ?? '' }}
        onFilterChange={(_key: string, valor: string) => setTipo(esTipo(valor) ? valor : undefined)}
        onClear={limpiarFiltro}
        showClear={Boolean(tipo)}
        showActiveFilterChips
        loading={cargando}
      />

      {errores.map(({ estado, mensaje }) => (
        <EstadoError
          key={mensaje}
          error={estado.error}
          mensaje={mensaje}
          onReintentar={estado.reintentar}
          coleccion
        />
      ))}

      {enAtencion.length > 0 && (
        <Section title="Incidencias abiertas" divider>
          <Stack gap={3}>
            {enAtencion.map((incidencia) => (
              <Inline key={incidencia.id} gap={2} align="center" justify="between">
                <Inline gap={2} align="center">
                  <Badge variant="warning">En atención</Badge>
                  <span className="ui-text-label-md" style={{ color: 'var(--ui-color-text)' }}>
                    {incidencia.tipo_interno}
                  </span>
                  <time
                    dateTime={incidencia.abierta_en}
                    className="ui-text-body-xs"
                    style={{ color: 'var(--ui-color-text-muted)' }}
                  >
                    {formatearFechaHora(incidencia.abierta_en)}
                  </time>
                </Inline>
                {onResolverIncidencia && (
                  <Button
                    variant="secondary"
                    size="sm"
                    type="button"
                    onClick={() => onResolverIncidencia(incidencia)}
                  >
                    Resolver incidencia
                  </Button>
                )}
              </Inline>
            ))}
          </Stack>
        </Section>
      )}

      {!ocultarLinea && (
        <Timeline
          items={visibles}
          reverse
          loading={cargando}
          aria-label="Histórico del viaje"
          emptyState={
            tipo ? (
              <EstadoVacio
                compacto
                titulo="Sin resultados"
                accion={
                  <Button variant="secondary" size="sm" type="button" onClick={limpiarFiltro}>
                    Limpiar filtro
                  </Button>
                }
              />
            ) : (
              <EstadoVacio
                compacto
                titulo="Aún no hay registros en el histórico."
                accion={accionesVacio}
              />
            )
          }
        />
      )}
    </Stack>
  );
}
