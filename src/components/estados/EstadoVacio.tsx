import type { ReactNode } from 'react';
import { EmptyState } from '@ai27-tech/ui';

interface EstadoVacioProps {
  readonly titulo: string;
  readonly descripcion?: string;
  /** Acción que corresponde al caso: «Limpiar filtro», «Crear viaje», etc. */
  readonly accion?: ReactNode;
}

/** Estado vacío: no hay datos tras una carga correcta. */
export function EstadoVacio({ titulo, descripcion, accion }: EstadoVacioProps) {
  return <EmptyState title={titulo} description={descripcion} action={accion} />;
}
