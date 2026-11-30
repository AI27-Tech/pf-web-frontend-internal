// BRECHA-UI: la librería no tiene skeletons de lista seleccionable ni de chat (BRECHAS-UI #6).
import { Skeleton } from '@ai27-tech/ui';
import estilos from './conversaciones.module.css';

/**
 * Placeholders con la forma de lo que va a llegar (`Skeleton` de la librería), para que la
 * pantalla no salte al cargar: filas de la lista y conversación abierta.
 */

/** Filas como las de `ListaTrabajo`: cliente, etiqueta y hora. */
export function SkeletonListaConversaciones({ filas = 6 }: { filas?: number }) {
  return (
    <div role="status" aria-label="Cargando conversaciones" className={estilos.listaScroll}>
      {Array.from({ length: filas }, (_, indice) => (
        <div key={indice} className={estilos.skeletonFila}>
          <Skeleton variant="text" width={`${40 + ((indice * 13) % 25)}%`} />
          <Skeleton variant="rect" width="4.5rem" height="1.25rem" />
          <Skeleton variant="text" width="2.5rem" className={estilos.filaFecha} />
        </div>
      ))}
    </div>
  );
}

/** Burbujas alternadas (cliente a la izquierda, equipo a la derecha), con su hora. */
const BURBUJAS = [
  { lado: 'cliente', ancho: '18rem', alto: '2.75rem' },
  { lado: 'equipo', ancho: '13rem', alto: '2.25rem' },
  { lado: 'cliente', ancho: '10rem', alto: '2.25rem' },
  { lado: 'equipo', ancho: '16rem', alto: '3.5rem' },
] as const;

/** Cabecera, mensajes y compositor, con las mismas medidas que `PanelConversacion`. */
export function SkeletonConversacion() {
  return (
    <div role="status" aria-label="Cargando conversación" className={estilos.panel}>
      <div className={estilos.cabecera}>
        <Skeleton variant="text" width="55%" height="1.5rem" />
        <Skeleton variant="text" width="30%" />
        <div className={estilos.cabeceraEstado}>
          <Skeleton variant="rect" width="4.5rem" height="1.25rem" />
          <Skeleton variant="rect" width="5.5rem" height="1.25rem" />
        </div>
      </div>
      <div className={estilos.mensajes}>
        <Skeleton variant="text" width="9rem" className={estilos.dia} />
        {BURBUJAS.map(({ lado, ancho, alto }, indice) => (
          <div
            key={indice}
            className={`${estilos.skeletonMensaje} ${
              lado === 'cliente' ? estilos.mensajeCliente : estilos.mensajeEquipo
            }`}
          >
            <Skeleton variant="text" width="3.5rem" />
            <Skeleton
              variant="rect"
              width={ancho}
              height={alto}
              className={estilos.skeletonBurbuja}
            />
          </div>
        ))}
      </div>
      <div className={estilos.compositor}>
        <div className={estilos.skeletonCompositor}>
          <Skeleton variant="text" width="40%" />
        </div>
      </div>
    </div>
  );
}
