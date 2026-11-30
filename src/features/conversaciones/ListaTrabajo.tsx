// BRECHA-UI: la librería no tiene lista seleccionable con fila elegida y marca lateral de atención (BRECHAS-UI #2).
import { Alert } from '@ai27-tech/ui';
import { EnlaceAccion } from '@/components/acciones/EnlaceAccion';
import { BloqueError } from '@/components/feedback/BloqueError';
import { ErrorSinAcceso, ErrorSinBandeja } from '@/lib/api/conversaciones';
import type { Conversacion } from '@/lib/contracts/conversaciones';
import { BannerEstado } from './BannerEstado';
import { EtiquetasConversacion } from './EtiquetasConversacion';
import { SkeletonListaConversaciones } from './SkeletonsConversaciones';
import { useCargaAlFinal } from './useCargaAlFinal';
import estilos from './conversaciones.module.css';

/** Hora si es de hoy; si no, día y mes. */
function formatoCompacto(iso: string): string {
  const fecha = new Date(iso);
  return fecha.toDateString() === new Date().toDateString()
    ? fecha.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : fecha.toLocaleDateString([], { day: '2-digit', month: 'short' });
}

/** Parte media: la lista de conversaciones. La elegida se abre en la columna derecha. */
export function ListaTrabajo({
  items,
  sujetoId,
  nombres,
  seleccionada,
  onSelect,
  onMas,
  hayMas,
  cargando,
  cargandoMas,
  error,
  reintentar,
  desactualizada = false,
  actualizadoEn = null,
}: {
  items: Conversacion[];
  sujetoId: string;
  nombres: Record<string, string>;
  seleccionada?: string;
  onSelect: (id: string) => void;
  onMas: () => void;
  hayMas: boolean;
  cargando: boolean;
  cargandoMas: boolean;
  error: Error | null;
  reintentar: () => void;
  /**
   * La falla de polling de la bandeja se avisa aquí solo cuando no hay panel de
   * conversación abierto; con el panel abierto lo avisa su `BannerEstado` (Req 11.5).
   */
  desactualizada?: boolean;
  actualizadoEn?: Date | null;
}) {
  // Al llegar al final de la lista se pide la siguiente página; "Cargar más" queda de respaldo.
  const { raiz, fin } = useCargaAlFinal({
    activo: hayMas && !cargando && !cargandoMas && !error,
    onCargar: onMas,
    elementos: items.length,
  });
  if (cargando) return <SkeletonListaConversaciones />;
  if (error instanceof ErrorSinBandeja)
    return (
      <div className={estilos.listaAviso}>
        {/* 404: estado "bandeja no disponible" (no es un error ni un Toast); sesión y menú siguen. */}
        <Alert variant="info">
          <strong>Bandeja no disponible.</strong> No tienes una bandeja asignada.
        </Alert>
      </div>
    );
  if (error instanceof ErrorSinAcceso)
    return (
      <div className={estilos.listaAviso}>
        <Alert variant="danger">No tienes autorización para esta bandeja.</Alert>
      </div>
    );
  if (error && !items.length)
    return (
      <div className={estilos.listaAviso}>
        <BloqueError mensaje={error.message} onReintentar={reintentar} />
      </div>
    );
  return (
    <div ref={raiz} className={estilos.listaScroll}>
      {/* Sin aviso no se pinta nada: un contenedor vacío dejaría una franja con padding. */}
      {desactualizada && (
        <div className={estilos.listaAviso}>
          <BannerEstado razon={null} desactualizada actualizadoEn={actualizadoEn} />
        </div>
      )}
      {!items.length ? (
        <p className={estilos.listaAviso}>La bandeja no tiene conversaciones.</p>
      ) : (
        <ul className={estilos.filas} aria-label="Conversaciones">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className={estilos.fila}
                onClick={() => onSelect(item.id)}
                aria-current={seleccionada === item.id ? 'true' : undefined}
                data-sin-respuesta={item.sin_respuesta ? 'true' : undefined}
              >
                <strong className={estilos.filaNombre}>
                  {nombres[item.cliente_id] ?? 'Cliente no disponible'}
                </strong>
                <EtiquetasConversacion conversacion={item} sujetoId={sujetoId} />
                <small className={estilos.filaFecha}>{formatoCompacto(item.abierta_en)}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && items.length > 0 && (
        <div className={estilos.listaAviso}>
          <Alert variant="danger">{error.message}</Alert>
        </div>
      )}
      {hayMas && (
        <div ref={fin} className={estilos.listaPie}>
          <EnlaceAccion onClick={onMas} disabled={cargandoMas}>
            {cargandoMas ? 'Cargando...' : 'Cargar más'}
          </EnlaceAccion>
        </div>
      )}
    </div>
  );
}
