import {
  Card,
  CardBody,
  CardHeader,
  DescriptionList,
  EmptyState,
  SkeletonText,
} from '@ai27-tech/ui';
import { GitCompareArrows } from 'lucide-react';

import type { ReporteEstados } from '@/lib/contracts/reportes';
import { distribucionPorEstado } from './distribucion';

export interface TarjetaCambiosEstadoProps {
  /** `null` mientras carga. */
  readonly estados: ReporteEstados | null;
}

/**
 * Conteos de `reporteEstados` en «Últimos 7 días» (DEC-136 #3). Son cambios de estado
 * ocurridos en el periodo agrupados por estado destino, no viajes que hoy están en cada
 * estado: un viaje que pasa por tres estados suma en los tres. `permanencia_promedio_seg`
 * llega `null` en V1 y no se muestra.
 */
export function TarjetaCambiosEstado({ estados }: TarjetaCambiosEstadoProps) {
  const filas = estados ? distribucionPorEstado(estados.conteos) : [];
  return (
    <Card variant="outlined">
      <CardHeader
        title="Cambios de estado en el periodo"
        subtitle="Transiciones registradas por estado destino; no son viajes por estado"
        media={<GitCompareArrows size={16} aria-hidden="true" />}
      />
      <CardBody>
        {estados === null ? (
          <div role="status" aria-label="Cargando cambios de estado">
            <SkeletonText lines={3} />
          </div>
        ) : filas.length === 0 ? (
          <EmptyState size="sm" title="Sin cambios de estado en el periodo." />
        ) : (
          <DescriptionList
            aria-label="Cambios de estado por estado destino"
            columns={3}
            items={filas.map((fila) => ({
              label: fila.estado,
              value: `${fila.conteo} (${fila.porcentaje} %)`,
            }))}
          />
        )}
      </CardBody>
    </Card>
  );
}
