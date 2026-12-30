import { inicioDiaPanel, inicioMesPanel, inicioSemanaPanel } from '@/lib/fechas';

/** Periodos predefinidos para filtrar por fecha. «Todos» no filtra. */
export type Periodo = 'todos' | 'hoy' | 'semana' | 'mes';

/** Valores de los filtros de la barra. `busqueda`, `estado` y `cliente` vacíos no filtran. */
export interface FiltrosViajes {
  readonly busqueda: string;
  readonly estado: string;
  readonly cliente: string;
  readonly periodo: Periodo;
}

export const FILTROS_INICIALES: FiltrosViajes = {
  busqueda: '',
  estado: '',
  cliente: '',
  periodo: 'todos',
};

/** Fila mínima que necesita el filtro. Cumple con `FilaViaje` del reporte. */
export interface FilaFiltrable {
  readonly viaje_id?: string | undefined;
  readonly estado: string;
  readonly cliente_id?: string | undefined;
  readonly creado_en?: string | undefined;
}

/**
 * Inicio del periodo en la zona del panel, `America/Mexico_City` (DEC-156 #6), sin importar la
 * zona del navegador: hoy a las 00:00, el lunes de la semana, o el día 1 del mes.
 * Devuelve null para «Todos».
 */
export function inicioPeriodo(periodo: Periodo, ahora: Date): Date | null {
  if (periodo === 'todos') return null;
  if (periodo === 'semana') return inicioSemanaPanel(ahora);
  if (periodo === 'mes') return inicioMesPanel(ahora);
  return inicioDiaPanel(ahora);
}

/** Una marca cae en el periodo si es igual o posterior al inicio. Sin marca, no cae. */
function enPeriodo(marca: string | null | undefined, periodo: Periodo, ahora: Date): boolean {
  const inicio = inicioPeriodo(periodo, ahora);
  if (inicio === null) return true;
  if (!marca) return false;
  const instante = new Date(marca).getTime();
  return !Number.isNaN(instante) && instante >= inicio.getTime();
}

function coincideBusqueda(viajeId: string | undefined, busqueda: string): boolean {
  const texto = busqueda.trim().toLowerCase();
  return texto === '' || (viajeId ?? '').toLowerCase().includes(texto);
}

/**
 * Filas que cumplen la búsqueda por viaje, el filtro de estado, el de cliente y el de fecha. La fecha es la de creación («Creado»):
 * en «En curso» ningún viaje tiene cierre, y el cierre no cuenta. Función pura: quien la llama fija `ahora`.
 * El orden no cambia.
 */
export function filtrarViajes<T extends FilaFiltrable>(
  filas: readonly T[],
  filtros: FiltrosViajes,
  ahora: Date,
): T[] {
  return filas.filter(
    (fila) =>
      coincideBusqueda(fila.viaje_id, filtros.busqueda) &&
      (filtros.estado === '' || fila.estado === filtros.estado) &&
      (filtros.cliente === '' || fila.cliente_id === filtros.cliente) &&
      enPeriodo(fila.creado_en, filtros.periodo, ahora),
  );
}
