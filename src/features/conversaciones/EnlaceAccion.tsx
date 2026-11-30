import type { ReactNode } from 'react';
import estilos from './conversaciones.module.css';

/**
 * Acción que se ve como hipervínculo ("Cargar más"). Sigue siendo un `button`: ejecuta algo en la
 * página y no navega, así que conserva el rol y el teclado de un botón.
 */
export function EnlaceAccion({
  children,
  onClick,
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button type="button" className={estilos.enlace} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}
