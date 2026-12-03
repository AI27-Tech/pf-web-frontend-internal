import { inicioDiaPanel, inicioMesPanel, inicioSemanaPanel } from '@/lib/fechas';

/** Periodos predefinidos para filtrar por fecha. «Todos» no filtra. */
export type Periodo = 'todos' | 'hoy' | 'semana' | 'mes';

/** Valores de los filtros de la barra. `estado` vacío significa todos los estados. */
export interface FiltrosViajes {
  readonly estado: string;
  readonly periodo: Periodo;
}

export const FILTROS_INICIALES: FiltrosViajes = { estado: '', periodo: 'todos' };

/** Fila mínima que necesita el filtro. Cumple con `FilaViaje` del reporte. */
export interface FilaFiltrable {
  readonly estado: string;
  readonly creado_en?: string | undefined;
  readonly cerrado_en?: string | null | undefined;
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

/**
 * Filas que cumplen el filtro de estado y el de fecha. Con `incluirCierre` (por omisión), la fecha
 * coincide si la creación o el cierre caen en el periodo («Creado o cerrado»); sin él, solo cuenta
 * la creación («Creado»), que es el rótulo de «En curso», donde ningún viaje tiene cierre. Función
 * pura: quien la llama fija `ahora`. El orden no cambia.
 */
export function filtrarViajes<T extends FilaFiltrable>(
  filas: readonly T[],
  filtros: FiltrosViajes,
  ahora: Date,
  incluirCierre = true,
): T[] {
  return filas.filter(
    (fila) =>
      (filtros.estado === '' || fila.estado === filtros.estado) &&
      (enPeriodo(fila.creado_en, filtros.periodo, ahora) ||
        (incluirCierre && enPeriodo(fila.cerrado_en, filtros.periodo, ahora))),
  );
}
