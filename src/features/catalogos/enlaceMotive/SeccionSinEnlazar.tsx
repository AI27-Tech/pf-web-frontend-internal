/*
 * «Vehículos de Motive sin enlazar» (R7, E5-HU-039, DEC-163). Va encima de la tabla de vehículos
 * (D-3 [PROPUESTA]). La lista llega completa (D-4) y ya ordenada por `number` (D-9); aquí no se
 * filtra nada. B2710 y B2711 («en reserva») se ven como cualquier otra fila sin sugerencias (R7.11).
 */
import { Alert, Button, EmptyState, Inline, Section, Stack, Table } from '@ai27-tech/ui';
import type { Column } from '@ai27-tech/ui';
import { ApiError } from '@/lib/api/errors';
import type { Vehiculo } from '@/lib/contracts/catalogos';
import type { VehiculoMotiveSinEnlazar } from '@/lib/contracts/enlacesMotive';
import { formatearFechaHora } from '@/lib/fechas';
import { FilaSugerencias } from './FilaSugerencias';
import { SIN_NUMERO, mensajeErrorEnlace } from './mensajes';
import { useEnlacesVigentes, useEnlazar, useSinEnlazar } from './useEnlaceMotive';

export interface SeccionSinEnlazarProps {
  /** Catálogo de vehículos ya cargado por la pestaña. */
  readonly vehiculos: readonly Vehiculo[] | undefined;
  readonly onAviso: (texto: string) => void;
}

export function SeccionSinEnlazar({ vehiculos, onAviso }: SeccionSinEnlazarProps) {
  const lista = useSinEnlazar();
  const vigentes = useEnlacesVigentes();
  const enlazar = useEnlazar();

  // Un 403 no es un fallo que reintentar: el rol no ve esta lista (R7.9).
  if (lista.error instanceof ApiError && lista.error.status === 403) return null;

  const confirmar = (fila: VehiculoMotiveSinEnlazar, vehiculoId: string) => {
    enlazar.reset();
    enlazar.mutate(
      { vehiculoId, vehicleId: fila.vehicle_id },
      { onSuccess: () => onAviso('Vehículo de Motive enlazado.') },
    );
  };

  const columnas: Column<VehiculoMotiveSinEnlazar>[] = [
    { key: 'number', header: 'Número', cell: (f) => f.number?.trim() || SIN_NUMERO },
    { key: 'vehicle_id', header: 'Identificador', cell: (f) => f.vehicle_id },
    { key: 'vin', header: 'VIN', cell: (f) => f.vin || '—' },
    {
      key: 'primera',
      header: 'Primera muestra',
      cell: (f) => formatearFechaHora(f.primera_muestra_en),
    },
    {
      key: 'ultima',
      header: 'Última muestra',
      cell: (f) => formatearFechaHora(f.ultima_muestra_en),
    },
    {
      key: 'sugerencias',
      header: 'Enlace',
      cell: (f) => (
        <FilaSugerencias
          fila={f}
          vehiculos={vehiculos}
          enlacesVigentes={vigentes.data}
          enviando={enlazar.isPending}
          onConfirmar={(vehiculoId) => confirmar(f, vehiculoId)}
        />
      ),
    },
  ];

  return (
    <Section
      title="Vehículos de Motive sin enlazar"
      description="Elige a qué vehículo del catálogo corresponde cada uno. Nada se enlaza sin tu confirmación."
    >
      <Stack gap={3}>
        {enlazar.error && <Alert variant="danger">{mensajeErrorEnlace(enlazar.error)}</Alert>}
        {lista.error ? (
          <Alert variant="danger">
            <Stack gap={2}>
              <span>No se pudo cargar la lista de vehículos de Motive.</span>
              <Inline>
                <Button size="sm" variant="outline" onClick={() => void lista.refetch()}>
                  Reintentar
                </Button>
              </Inline>
            </Stack>
          </Alert>
        ) : (
          <Table<VehiculoMotiveSinEnlazar>
            aria-label="Vehículos de Motive sin enlazar"
            columns={columnas}
            data={lista.data ?? []}
            rowKey={(f) => f.vehicle_id}
            loading={lista.isPending}
            loadingRows={3}
            emptyState={
              <EmptyState
                size="sm"
                title="No hay vehículos de Motive pendientes de enlazar"
                description="Cuando Motive reporte un vehículo nuevo sin enlace, aparecerá aquí."
              />
            }
          />
        )}
      </Stack>
    </Section>
  );
}
