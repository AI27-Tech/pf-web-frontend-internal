import type { ReactNode } from 'react';
import { EmptyState } from '@ai27-tech/ui';

interface EstadoVacioProps {
  readonly titulo: string;
  readonly descripcion?: string;
  /** Acción que corresponde al caso: «Limpiar filtro», «Crear viaje», etc. */
  readonly accion?: ReactNode;
  /** Versión pequeña para secciones dentro de una tarjeta. */
  readonly compacto?: boolean;
}

/** Estado vacío: no hay datos tras una carga correcta. */
export function EstadoVacio({ titulo, descripcion, accion, compacto = false }: EstadoVacioProps) {
  return (
    <EmptyState
      size={compacto ? 'sm' : 'md'}
      title={titulo}
      description={descripcion}
      action={accion}
    />
  );
}
