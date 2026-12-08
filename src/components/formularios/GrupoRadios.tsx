// BRECHA-UI: la librería no tiene RadioGroup que se integre con FormField (BRECHAS-UI #8).
import type { ReactNode } from 'react';
import { Grid } from '@ai27-tech/ui';

interface GrupoRadiosProps {
  /** Lo inyecta `FormField`: enlaza la etiqueta con el grupo. */
  id?: string;
  /** Lo inyecta `FormField`: enlaza la ayuda y el error con el grupo. */
  'aria-describedby'?: string;
  /** Lo inyecta `FormField`; se descarta porque un `div` no lo admite. Cada `Radio` lleva el suyo. */
  invalid?: boolean;
  /** Nombre accesible del grupo. */
  etiqueta: string;
  /** Columnas en pantallas anchas. En pantallas angostas la rejilla baja sola. */
  columnas?: number;
  children: ReactNode;
}

/**
 * Grupo de radios en rejilla para meter en un `FormField`. Muestra todas las opciones a la vista,
 * sin lista desplegable, y recibe lo que el campo inyecta (`id`, `aria-describedby`). La librería
 * no trae `RadioGroup` (BRECHAS-UI #8).
 */
export function GrupoRadios({
  id,
  'aria-describedby': describedBy,
  etiqueta,
  columnas = 3,
  children,
}: GrupoRadiosProps) {
  return (
    <Grid
      id={id}
      gap={2}
      columns={columnas}
      role="radiogroup"
      aria-label={etiqueta}
      aria-describedby={describedBy}
    >
      {children}
    </Grid>
  );
}
