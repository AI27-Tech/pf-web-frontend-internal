// BRECHA-UI: la librería no tiene Button variant="link" (BRECHAS-UI #7).
import type { ReactNode } from 'react';
import estilos from './EnlaceAccion.module.css';

interface EnlaceAccionProps {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  /** Nombre accesible completo cuando el texto visible solo dice "Editar". */
  'aria-label'?: string;
}

/**
 * Acción que se ve como hipervínculo ("Cargar más", "Editar"). Sigue siendo un `button`: ejecuta
 * algo en la página y no navega, así que conserva el rol y el teclado de un botón.
 */
export function EnlaceAccion({
  children,
  onClick,
  disabled = false,
  'aria-label': etiqueta,
}: EnlaceAccionProps) {
  return (
    <button
      type="button"
      className={estilos.raiz}
      onClick={onClick}
      disabled={disabled}
      aria-label={etiqueta}
    >
      {children}
    </button>
  );
}
