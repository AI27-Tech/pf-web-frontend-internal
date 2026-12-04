import { CheckCircle2, Inbox, Siren, UserCheck } from 'lucide-react';
import { Grid, Stat } from '@ai27-tech/ui';
import type { EmergenciaReaccion } from '@/lib/contracts/emergencias';
import styles from './EstadisticasBandeja.module.css';

interface EstadisticasBandejaProps {
  items: EmergenciaReaccion[];
  cargando: boolean;
  /** Hay más páginas por cargar: los conteos solo cubren lo ya cargado. */
  hayMas: boolean;
}

/** Métricas de los casos de la bandeja. Se calculan sobre los casos cargados. */
export function EstadisticasBandeja({ items, cargando, hayMas }: EstadisticasBandejaProps) {
  const contar = (estado: EmergenciaReaccion['estado']) =>
    items.filter((caso) => caso.estado === estado).length;
  const abiertas = contar('abierta');
  const hayAbiertas = abiertas > 0;
  const sinResponsable = items.filter((caso) => !caso.reclamo_activo).length;
  const apoyo = hayMas ? 'En los casos cargados' : undefined;

  return (
    <Grid gap={3} minItemWidth="200px">
      <Stat
        label="Abiertas"
        className={hayAbiertas ? styles.destacada : undefined}
        value={abiertas}
        helpText={apoyo ?? 'Esperan atención'}
        icon={
          <span className={hayAbiertas ? styles.iconoAlerta : undefined}>
            <Siren size={18} aria-hidden="true" />
          </span>
        }
        loading={cargando}
      />
      <Stat
        label="En atención"
        value={contar('en_atencion')}
        helpText={apoyo ?? 'Con responsable'}
        icon={<UserCheck size={18} aria-hidden="true" />}
        loading={cargando}
      />
      <Stat
        label="Resueltas"
        value={contar('resuelta')}
        helpText={apoyo ?? 'Pendientes de cierre'}
        icon={<CheckCircle2 size={18} aria-hidden="true" />}
        loading={cargando}
      />
      <Stat
        label="Sin responsable"
        value={sinResponsable}
        helpText={apoyo ?? 'Nadie las ha reclamado'}
        icon={<Inbox size={18} aria-hidden="true" />}
        loading={cargando}
      />
    </Grid>
  );
}
