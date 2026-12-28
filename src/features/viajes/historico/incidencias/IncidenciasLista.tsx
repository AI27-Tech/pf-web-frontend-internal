import type { ReactNode } from 'react';
import { Badge, Button, Divider, Inline, Stack } from '@ai27-tech/ui';

import { EstadoError, EstadoVacio } from '@/components/estados';
import { formatearFechaHora } from '@/lib/fechas';
import type { Incidencia } from '@/lib/contracts/historicoViaje';

import { CargaBloques } from '../CargaBloques';
import type { HistoricoVm } from '../tiposSeccion';

/** Incidencias como bloques, igual que la bitácora. Resolver solo si el rol lo permite. */
export function IncidenciasLista({
  estado,
  puedeCorregir,
  onResolver,
  accionVacio,
}: {
  readonly estado: HistoricoVm['incidencias'];
  readonly puedeCorregir: boolean;
  readonly onResolver: (incidencia: Incidencia) => void;
  /** Acción del rol dentro del vacío; solo la recibe quien ya puede hacerla desde el encabezado. */
  readonly accionVacio?: ReactNode;
}) {
  if (estado.cargando) {
    return <CargaBloques recurso="incidencias" />;
  }
  if (estado.error) {
    return (
      <EstadoError
        error={estado.error}
        mensaje="No se pudieron cargar las incidencias."
        onReintentar={estado.reintentar}
        coleccion
      />
    );
  }
  const items = estado.datos?.items ?? [];
  if (items.length === 0) {
    return (
      <EstadoVacio
        compacto
        titulo="No hay incidencias registradas en este viaje."
        accion={accionVacio}
      />
    );
  }
  return (
    <Stack gap={3}>
      {items.map((incidencia: Incidencia, indice) => {
        const resuelta = incidencia.estado === 'resuelta';
        return (
          <Stack key={incidencia.id} gap={3}>
            {indice > 0 && <Divider />}
            <Stack gap={1}>
              <Inline gap={2} align="center" wrap>
                <span className="ui-text-label-md" style={{ color: 'var(--ui-color-text)' }}>
                  {incidencia.tipo_interno}
                </span>
                <Badge variant={resuelta ? 'neutral' : 'warning'}>
                  {resuelta ? 'Resuelta' : 'En atención'}
                </Badge>
              </Inline>
              <p
                className="ui-text-body-xs"
                style={{ margin: 0, color: 'var(--ui-color-text-muted)' }}
              >
                Abierta en {formatearFechaHora(incidencia.abierta_en)}
                {incidencia.resuelta_en
                  ? ` · Resuelta en ${formatearFechaHora(incidencia.resuelta_en)}`
                  : ''}
              </p>
            </Stack>
            {!resuelta && puedeCorregir && (
              <Inline gap={0} wrap={false}>
                <Button
                  variant="secondary"
                  size="sm"
                  type="button"
                  onClick={() => onResolver(incidencia)}
                >
                  Resolver incidencia
                </Button>
              </Inline>
            )}
          </Stack>
        );
      })}
    </Stack>
  );
}
