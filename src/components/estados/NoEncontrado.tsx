import type { ReactNode } from 'react';
import { EmptyState } from '@ai27-tech/ui';

interface NoEncontradoProps {
  readonly titulo?: string;
  readonly descripcion?: string;
  /** Salida opcional (p. ej. un enlace para volver). */
  readonly accion?: ReactNode;
}

/**
 * Estado «no encontrado» (404): el recurso no existe o queda fuera del alcance. No sugiere
 * un permiso faltante ni ofrece reintentar, porque reintentar no cambia el resultado.
 */
export function NoEncontrado({
  titulo = 'No encontrado',
  descripcion = 'Revisa el enlace o vuelve a la lista.',
  accion,
}: NoEncontradoProps) {
  return <EmptyState role="status" title={titulo} description={descripcion} action={accion} />;
}
