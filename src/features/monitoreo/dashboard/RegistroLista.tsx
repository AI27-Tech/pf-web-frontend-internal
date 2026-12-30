/*
 * Lista de registros del histórico (bitácora, incidencias, estadías).
 */
import type { ReactNode } from 'react';
import estilos from './registroLista.module.css';

export interface RegistroItem {
  readonly id: string;
  readonly icono: ReactNode;
  /** Mensaje principal. */
  readonly titulo: string;
  /** Información secundaria. */
  readonly detalle: string;
  /** Resalta el ícono, p. ej. una incidencia en atención. */
  readonly alerta?: boolean;
  /** Etiquetas o botones bajo el detalle. */
  readonly extra?: ReactNode;
}

export function RegistroLista({
  items,
  etiqueta,
}: {
  readonly items: readonly RegistroItem[];
  readonly etiqueta: string;
}) {
  return (
    <ol className={estilos.lista} aria-label={etiqueta}>
      {items.map((item) => (
        <li key={item.id} className={estilos.registro}>
          <span className={`${estilos.icono} ${item.alerta ? estilos.iconoAlerta : ''}`}>
            {item.icono}
          </span>
          <div className={estilos.cuerpo}>
            <p className={`ui-text-body-sm ${estilos.titulo}`}>{item.titulo}</p>
            <p className={`ui-text-body-xs ${estilos.detalle}`}>{item.detalle}</p>
            {item.extra && <div className={estilos.extra}>{item.extra}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}
