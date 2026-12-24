import type { ReactNode } from 'react';
import { SkeletonText } from '@ai27-tech/ui';

interface EstadoCargaProps {
  /** Nombre accesible de lo que se está cargando (p. ej. «Cargando viajes»). */
  readonly etiqueta?: string;
  /** Líneas del esqueleto por defecto. */
  readonly lineas?: number;
  /** Esqueleto propio de la pantalla; sustituye al genérico y conserva `role="status"`. */
  readonly children?: ReactNode;
}

/** Estado de carga: esqueleto anunciado como `role="status"`. */
export function EstadoCarga({ etiqueta = 'Cargando', lineas = 2, children }: EstadoCargaProps) {
  return (
    <div role="status" aria-label={etiqueta}>
      {children ?? <SkeletonText lines={lineas} />}
    </div>
  );
}
