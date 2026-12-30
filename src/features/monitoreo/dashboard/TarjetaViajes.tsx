import type { ReactNode } from 'react';
import { Pagination, Table, type Column } from '@ai27-tech/ui';

import type { FilaViaje } from '@/lib/contracts/reportes';
import { formatearFechaHora } from '@/lib/fechas';

import { EstadoViajeBadge } from '@/features/viajes/EstadoViajeBadge';
import { TAMANOS_PAGINA, paginar } from './paginar';

export interface TarjetaViajesProps {
  /** Filas completas, en el orden del `bff`. `null` mientras carga. */
  readonly filas: readonly FilaViaje[] | null;
  /** Página ya ajustada al rango válido (base 1). */
  readonly pagina: number;
  readonly tamano: number;
  /** Nombre de cada cliente por id; si falta, se muestra el id. */
  readonly nombresCliente?: Readonly<Record<string, string>>;
  readonly onPaginaChange: (pagina: number) => void;
  readonly onTamanoChange: (tamano: number) => void;
  readonly onSeleccionar?: (viajeId: string) => void;
  readonly vacio?: ReactNode;
}

function columnasViajes(nombresCliente: Readonly<Record<string, string>>): Column<FilaViaje>[] {
  return [
    {
      key: 'viaje',
      header: 'Viaje',
      cell: (fila) => <strong>{fila.viaje_id}</strong>,
    },
    {
      key: 'estado',
      header: 'Estado',
      cell: (fila) => <EstadoViajeBadge estado={fila.estado} />,
    },
    {
      key: 'cliente',
      header: 'Cliente',
      cell: (fila) => (
        <span className="ui-text-body-sm">
          {fila.cliente_id ? (nombresCliente[fila.cliente_id] ?? fila.cliente_id) : '—'}
        </span>
      ),
    },
    {
      key: 'creado',
      header: 'Creado',
      cell: (fila) => <span className="ui-text-body-sm">{formatearFechaHora(fila.creado_en)}</span>,
    },
  ];
}

/**
 * Panel de la tabla de viajes, de alto completo: la tabla se desplaza por dentro y la paginación
 * queda fija abajo. Sin título, sin líneas divisoras y sin enlace (rediseño del dashboard).
 */
export function TarjetaViajes({
  filas,
  nombresCliente = {},
  pagina,
  tamano,
  onPaginaChange,
  onTamanoChange,
  onSeleccionar,
  vacio,
}: TarjetaViajesProps) {
  const total = filas?.length ?? 0;
  const visibles = filas ? paginar(filas, pagina, tamano) : [];
  const mostrarPaginacion = total > TAMANOS_PAGINA[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <div style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
        {vacio ? (
          <div style={{ padding: 'var(--ui-space-4)' }}>{vacio}</div>
        ) : (
          <Table<FilaViaje>
            className="tabla-sin-lineas"
            aria-label="Viajes del reporte"
            data={visibles}
            rowKey={(fila) => fila.viaje_id}
            columns={columnasViajes(nombresCliente)}
            hoverable
            {...(onSeleccionar && {
              onRowClick: (fila: FilaViaje) => onSeleccionar(fila.viaje_id),
            })}
            stickyHeader
            loading={filas === null}
            loadingRows={tamano}
          />
        )}
      </div>
      {mostrarPaginacion && (
        <div style={{ padding: 'var(--ui-space-3) var(--ui-space-4)' }}>
          <Pagination
            page={pagina}
            pageSize={tamano}
            total={total}
            onPageChange={onPaginaChange}
            onPageSizeChange={onTamanoChange}
            pageSizeOptions={[...TAMANOS_PAGINA]}
            showInfo
          />
        </div>
      )}
    </div>
  );
}
