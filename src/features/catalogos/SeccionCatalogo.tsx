/*
 * Una lista de catálogo (vehículos, custodios): indicadores, búsqueda, filtros, tabla y
 * paginación. Es la misma para todos; cada catálogo solo aporta sus columnas, sus filtros y el
 * texto por el que se busca. La lista llega completa del `bff` (`todasLasPaginas`), así que
 * la búsqueda, los filtros y la paginación se resuelven aquí, en la UI.
 */

import { useEffect, useMemo, useReducer, useState } from 'react';

import { Button, EmptyState, FilterTable, Pagination, Stack } from '@ai27-tech/ui';
import type { Column, FilterDefinition, FilterValues } from '@ai27-tech/ui';

import { BloqueError } from '@/components/feedback/BloqueError';
import { SinPermiso } from '@/components/permisos/SinPermiso';
import { esProhibido } from '@/lib/api/errors';

const TAMANOS_DE_PAGINA = [10, 25, 50];

/** Sin acentos y en minúsculas, para que "perez" encuentre "Pérez". */
function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

type AccionFiltros =
  | { readonly tipo: 'sincronizar'; readonly claves: ReadonlySet<string> }
  | { readonly tipo: 'establecer'; readonly valores: FilterValues }
  | { readonly tipo: 'limpiar' };

/** La selección solo conserva filtros que siguen disponibles. */
function reducerFiltros(valores: FilterValues, accion: AccionFiltros): FilterValues {
  if (accion.tipo === 'limpiar') return {};
  if (accion.tipo === 'establecer') return accion.valores;
  const siguientes = Object.fromEntries(
    Object.entries(valores).filter(([clave]) => accion.claves.has(clave)),
  );
  return Object.keys(siguientes).length === Object.keys(valores).length ? valores : siguientes;
}

export interface SeccionCatalogoProps<T extends { readonly id: string; readonly estado: string }> {
  /** Nombre accesible de la tabla: "Vehículos". */
  readonly nombre: string;
  /** Plural en minúsculas para los textos: "vehículos". */
  readonly plural: string;
  readonly columnas: Column<T>[];
  readonly datos: T[] | undefined;
  readonly cargando: boolean;
  readonly error: Error | null;
  readonly onReintentar: () => void;
  /** Filtros por propiedad: la `key` es el nombre de la propiedad de la fila. */
  readonly filtros: FilterDefinition[];
  /** Texto de la fila contra el que se compara la búsqueda. */
  readonly textoBusqueda: (fila: T) => string;
  readonly placeholderBusqueda: string;
}

export function SeccionCatalogo<T extends { readonly id: string; readonly estado: string }>({
  nombre,
  plural,
  columnas,
  datos,
  cargando,
  error,
  onReintentar,
  filtros,
  textoBusqueda,
  placeholderBusqueda,
}: SeccionCatalogoProps<T>) {
  const [busqueda, setBusqueda] = useState('');
  // Si el padre retira un filtro, solo se elimina esa clave; las demás selecciones se conservan.
  const firmaFiltros = filtros.map((filtro) => filtro.key).join('|');
  const clavesFiltros = useMemo(
    () => new Set(firmaFiltros ? firmaFiltros.split('|') : []),
    [firmaFiltros],
  );
  const [filtrosAplicados, dispatchFiltros] = useReducer(reducerFiltros, {});
  const valores = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(filtrosAplicados).filter(([clave]) => clavesFiltros.has(clave)),
      ),
    [clavesFiltros, filtrosAplicados],
  );
  useEffect(() => {
    dispatchFiltros({ tipo: 'sincronizar', claves: clavesFiltros });
  }, [clavesFiltros]);
  const [pagina, setPagina] = useState(1);
  const [tamano, setTamano] = useState(TAMANOS_DE_PAGINA[0] ?? 10);

  const todos = useMemo(() => datos ?? [], [datos]);
  const filtrados = useMemo(() => {
    const consulta = normalizar(busqueda.trim());
    return todos.filter((fila) => {
      if (consulta && !normalizar(textoBusqueda(fila)).includes(consulta)) return false;
      const propiedades = fila as unknown as Record<string, unknown>;
      return Object.entries(valores).every(
        ([clave, valor]) => !valor || String(propiedades[clave] ?? '') === valor,
      );
    });
  }, [todos, busqueda, valores, textoBusqueda]);

  if (esProhibido(error)) {
    return <SinPermiso descripcion={`No tienes permiso para consultar los ${plural}.`} />;
  }
  if (error) {
    return (
      <BloqueError mensaje={`No se pudieron cargar los ${plural}.`} onReintentar={onReintentar} />
    );
  }

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / tamano));
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = filtrados.slice((paginaActual - 1) * tamano, paginaActual * tamano);
  const hayFiltros = busqueda.trim() !== '' || Object.values(valores).some(Boolean);

  const limpiar = () => {
    setBusqueda('');
    dispatchFiltros({ tipo: 'limpiar' });
    setPagina(1);
  };

  const vacio =
    todos.length === 0 ? (
      <EmptyState size="sm" title={`No hay ${plural} registrados.`} />
    ) : (
      <EmptyState
        size="sm"
        title="Sin resultados"
        description="Ninguno coincide con la búsqueda o los filtros."
        action={
          <Button variant="outline" size="sm" onClick={limpiar}>
            Limpiar filtros
          </Button>
        }
      />
    );

  return (
    <Stack gap={4}>
      <FilterTable<T>
        aria-label={nombre}
        columns={columnas}
        data={visibles}
        rowKey={(fila) => fila.id}
        density="compact"
        loading={cargando}
        emptyState={vacio}
        search={busqueda}
        onSearchChange={(valor) => {
          setBusqueda(valor);
          setPagina(1);
        }}
        searchPlaceholder={placeholderBusqueda}
        filters={filtros}
        filterValues={valores}
        onFilterChange={(clave, valor) => {
          dispatchFiltros({ tipo: 'establecer', valores: { ...valores, [clave]: valor } });
          setPagina(1);
        }}
        {...(hayFiltros && { onClear: limpiar })}
        totalCount={filtrados.length}
        filterLayout="toolbar"
      />
      {filtrados.length > (TAMANOS_DE_PAGINA[0] ?? 10) && (
        <Pagination
          page={paginaActual}
          pageSize={tamano}
          total={filtrados.length}
          onPageChange={setPagina}
          onPageSizeChange={(nuevo) => {
            setTamano(nuevo);
            setPagina(1);
          }}
          pageSizeOptions={TAMANOS_DE_PAGINA}
          showInfo={false}
        />
      )}
    </Stack>
  );
}
