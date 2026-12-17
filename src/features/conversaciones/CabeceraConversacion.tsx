// BRECHA-UI: la librería no tiene cabecera de panel con indicador de estado de punto (BRECHAS-UI #3).
import type { ReactNode } from 'react';
import { Badge, Button } from '@ai27-tech/ui';
import type { Conversacion } from '@/lib/contracts/conversaciones';
import { formatearHora } from '@/lib/fechas';
import { esEscribible } from './afordancias';
import { EtiquetasConversacion } from './EtiquetasConversacion';
import estilos from './conversaciones.module.css';

const TEXTO_ESTADO: Record<Conversacion['estado'], string> = {
  abierta: 'Abierta',
  solo_lectura: 'Ventana de escritura cerrada',
  cerrada: 'Cerrada',
};

interface CabeceraConversacionProps {
  conversacion: Conversacion;
  /** Nombre del cliente; sin él (cotizacion no lista clientes) se avisa que no está disponible. */
  nombreCliente: string | undefined;
  sujetoId: string;
  /** El rol solo consulta (SUP y COO). */
  soloLectura: boolean;
  puedeReclamar: boolean;
  puedeDevolverAlPool: boolean;
  puedeTransferir: boolean;
  puedeMarcarAtendida: boolean;
  /** Hay una acción en curso: se deshabilitan todas. */
  ocupado: boolean;
  onReclamar: () => void;
  onDevolver: () => void;
  onTransferir: () => void;
  onAtendida: () => void;
  actualizadoEn?: Date | null;
  children?: ReactNode;
}

/** Quién es el cliente, en qué estado está la conversación y qué puede hacer quien la mira. */
export function CabeceraConversacion({
  conversacion,
  nombreCliente,
  sujetoId,
  soloLectura,
  puedeReclamar,
  puedeDevolverAlPool,
  puedeTransferir,
  puedeMarcarAtendida,
  ocupado,
  onReclamar,
  onDevolver,
  onTransferir,
  onAtendida,
  actualizadoEn = null,
  children,
}: CabeceraConversacionProps) {
  // Una `abierta` con `escritura_hasta` vencida ya no admite escritura (el barrido la
  // materializa después): se muestra como ventana cerrada.
  const estadoVisible: Conversacion['estado'] =
    conversacion.estado === 'abierta' && !esEscribible(conversacion)
      ? 'solo_lectura'
      : conversacion.estado;
  const hayAcciones =
    puedeReclamar ||
    puedeDevolverAlPool ||
    puedeTransferir ||
    (puedeMarcarAtendida && !conversacion.atendida_en);
  return (
    <header className={estilos.cabecera}>
      <div className={estilos.cabeceraFila}>
        <div className={estilos.cabeceraInfo}>
          <strong className={estilos.cabeceraNombre}>
            {nombreCliente ?? 'Cliente no disponible'}
          </strong>
          <span className={estilos.cabeceraLinea}>
            <span className={estilos.cabeceraSubtitulo}>
              {conversacion.tipo === 'solicitud' ? 'Solicitud' : 'Viaje'} {conversacion.viaje_id}
            </span>
            {actualizadoEn && (
              <small className={estilos.cabeceraActualizado}>
                Actualizado: {formatearHora(actualizadoEn)}
              </small>
            )}
          </span>
        </div>
        {hayAcciones && (
          <div className={estilos.cabeceraAcciones}>
            {puedeReclamar && (
              <Button onClick={onReclamar} disabled={ocupado}>
                Reclamar
              </Button>
            )}
            {puedeDevolverAlPool && (
              <Button variant="outline" onClick={onDevolver} disabled={ocupado}>
                Devolver al pool
              </Button>
            )}
            {puedeTransferir && (
              <Button variant="outline" onClick={onTransferir} disabled={ocupado}>
                Transferir
              </Button>
            )}
            {puedeMarcarAtendida && !conversacion.atendida_en && (
              <Button variant="secondary" onClick={onAtendida} disabled={ocupado}>
                Marcar atendida
              </Button>
            )}
          </div>
        )}
      </div>
      <div className={estilos.cabeceraEstado}>
        <span className={estilos.estadoPunto} data-estado={estadoVisible}>
          {TEXTO_ESTADO[estadoVisible]}
        </span>
        <EtiquetasConversacion conversacion={conversacion} sujetoId={sujetoId} />
        {soloLectura && <Badge variant="info">Solo lectura</Badge>}
      </div>
      {children}
    </header>
  );
}
