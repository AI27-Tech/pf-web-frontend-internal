import { Grid } from '@ai27-tech/ui';
import { ShieldCheck, Truck } from 'lucide-react';
import type { ReporteViajes } from '@/lib/contracts/reportes';
import { EstadoViaje } from '@/lib/contracts/viajeDetalle';
import { conteosEnCurso } from './conteos';
import { conteoDeEstado } from './kpis';
import { TarjetaKpi } from './TarjetaKpi';

export interface FilaKpisProps {
  /** `null` mientras carga. */
  readonly viajes: ReporteViajes | null;
}

/**
 * Solo las cifras que aportan algo al monitorista: cuántos viajes van en tránsito y cuántos
 * están aprobados, agrupando las filas de `reporteViajes?en_curso=true` (DEC-136 #2).
 */
export function FilaKpis({ viajes }: FilaKpisProps) {
  const cargando = viajes === null;
  const conteos = viajes ? conteosEnCurso(viajes.filas) : null;
  const enTransito = conteos ? conteoDeEstado(conteos, EstadoViaje.EnTransito) : 0;
  const aprobados = conteos ? conteoDeEstado(conteos, EstadoViaje.Aprobado) : 0;
  return (
    <Grid minItemWidth="14rem" gap={3} role="group" aria-label="Indicadores de viajes en curso">
      <TarjetaKpi
        icono={<Truck size={16} />}
        etiqueta="Viajes en tránsito"
        valor={enTransito}
        unidad="viajes"
        cargando={cargando}
        pie="Viajes con estado en tránsito"
      />
      <TarjetaKpi
        icono={<ShieldCheck size={16} />}
        etiqueta="Viajes aprobados"
        valor={aprobados}
        unidad="viajes"
        cargando={cargando}
        pie="Viajes con estado aprobado"
      />
    </Grid>
  );
}
