// BRECHA-UI: usa cabecera, avisos y nota de solo lectura propios de panel (BRECHAS-UI #3).
import { useState } from 'react';
import { Alert, Button, Inline, Modal } from '@ai27-tech/ui';
import type { Conversacion, Mensaje } from '@/lib/contracts/conversaciones';
import { capacidades } from './afordancias';
import type { AccionEnCurso } from './useConversacion';
import { BannerEstado } from './BannerEstado';
import { CabeceraConversacion } from './CabeceraConversacion';
import { Compositor } from './Compositor';
import { DialogoTransferir } from './DialogoTransferir';
import { ListaMensajes } from './ListaMensajes';
import estilos from './conversaciones.module.css';

interface PanelConversacionProps {
  conversacion: Conversacion;
  /** Nombre del cliente de la conversación, si el rol puede listar clientes. */
  nombreCliente?: string | undefined;
  mensajes: Mensaje[];
  sujetoId: string;
  /** El rol solo consulta (SUP y COO): sin reclamar, responder, devolver ni marcar atendida. */
  soloLectura: boolean;
  /** El rol puede marcar atendida. El administrador reclama y responde, pero no atiende (DEC-152 #11). */
  puedeAtender: boolean;
  borrador: string;
  setBorrador: (v: string) => void;
  enviando: boolean;
  accionEnCurso: AccionEnCurso | null;
  error: Error | null;
  desactualizada: boolean;
  actualizadoEn: Date | null;
  hayMensajesAnteriores: boolean;
  cargandoAnteriores: boolean;
  onCargarAnteriores: () => void;
  onEnviar: (v: string) => void;
  onReclamar: () => void;
  onDevolver: () => void;
  onAtendida: () => void;
  /**
   * Solo en conversaciones de solicitud y para quien tiene `solicitud.transferir`: el destino es
   * un usuario de `cotizacion`. En viaje y emergencias no se ofrece (DT-28).
   */
  onTransferir?: (destinoId: string, motivo: string) => Promise<Error | null>;
  /**
   * El rol puede reclamar en este origen. En la solicitud solo `cotizacion` reclama; el
   * `administrador` recibe 403 (`solicitud.conversacion.reclamar`). Por omisión sí.
   */
  rolReclama?: boolean;
  /**
   * El rol interviene sin reclamo propio (el `administrador` en la solicitud, DEC-148 #20):
   * responde y transfiere el reclamo vigente. Por omisión no.
   */
  rolInterviene?: boolean;
}

/**
 * Panel derecho: la conversación abierta. Une la cabecera, los mensajes y el compositor, y
 * decide qué acciones se ofrecen según el reclamo y el rol. Los diálogos viven aquí.
 */
export function PanelConversacion({
  conversacion,
  nombreCliente,
  mensajes,
  sujetoId,
  soloLectura,
  puedeAtender,
  borrador,
  setBorrador,
  enviando,
  accionEnCurso,
  error,
  desactualizada,
  actualizadoEn,
  hayMensajesAnteriores,
  cargandoAnteriores,
  onCargarAnteriores,
  onEnviar,
  onReclamar,
  onDevolver,
  onAtendida,
  onTransferir,
  rolReclama = true,
  rolInterviene = false,
}: PanelConversacionProps) {
  const [confirmarDevolucion, setConfirmarDevolucion] = useState(false);
  const [transferir, setTransferir] = useState(false);
  const estado = capacidades(conversacion, sujetoId, { rolReclama, rolInterviene });
  // El estado de la conversación y del reclamo decide qué es posible; el rol, qué se ofrece (M10).
  const c = soloLectura
    ? {
        ...estado,
        puedeReclamar: false,
        puedeResponder: false,
        puedeDevolverAlPool: false,
        puedeMarcarAtendida: false,
        puedeTransferir: false,
      }
    : { ...estado, puedeMarcarAtendida: estado.puedeMarcarAtendida && puedeAtender };
  // Transfiere el responsable, o el administrador que interviene, y solo en la solicitud.
  const puedeTransferir =
    Boolean(onTransferir) && conversacion.tipo === 'solicitud' && c.puedeTransferir;
  const devolver = () => {
    if (borrador.trim()) setConfirmarDevolucion(true);
    else onDevolver();
  };

  return (
    <div className={estilos.panel}>
      <CabeceraConversacion
        conversacion={conversacion}
        nombreCliente={nombreCliente}
        sujetoId={sujetoId}
        soloLectura={soloLectura}
        puedeReclamar={c.puedeReclamar}
        puedeDevolverAlPool={c.puedeDevolverAlPool}
        puedeTransferir={puedeTransferir}
        puedeMarcarAtendida={c.puedeMarcarAtendida}
        ocupado={accionEnCurso !== null}
        onReclamar={onReclamar}
        onDevolver={devolver}
        onTransferir={() => setTransferir(true)}
        onAtendida={onAtendida}
        actualizadoEn={actualizadoEn}
      >
        <div className={estilos.avisos}>
          <BannerEstado razon={c.razonCompositor} desactualizada={desactualizada} />
          {error && (
            <Alert variant="danger" aria-live="assertive">
              {error.message}
            </Alert>
          )}
        </div>
      </CabeceraConversacion>
      <ListaMensajes
        conversacionId={conversacion.id}
        mensajes={mensajes}
        sujetoId={sujetoId}
        hayMensajesAnteriores={hayMensajesAnteriores}
        cargandoAnteriores={cargandoAnteriores}
        onCargarAnteriores={onCargarAnteriores}
      />
      {!soloLectura && (
        <Compositor
          borrador={borrador}
          setBorrador={setBorrador}
          onEnviar={onEnviar}
          deshabilitado={!c.puedeResponder || enviando}
          placeholder={c.razonCompositor ? 'No puedes responder todavía' : 'Escribe una respuesta'}
        />
      )}
      {soloLectura && (
        <p className={estilos.notaSoloLectura}>
          Solo lectura: tu rol consulta la conversación, no la atiende.
        </p>
      )}
      {transferir && onTransferir && (
        <DialogoTransferir
          abierto
          sujetoId={sujetoId}
          interviene={rolInterviene && conversacion.reclamo_activo?.responsable_id !== sujetoId}
          enviando={accionEnCurso === 'transferir'}
          onCerrar={() => setTransferir(false)}
          onTransferir={onTransferir}
        />
      )}
      <Modal
        open={confirmarDevolucion}
        onClose={() => setConfirmarDevolucion(false)}
        title="Devolver conversación al pool"
      >
        <p>
          Hay un borrador sin enviar. Si devuelves la conversación, conservarás el texto localmente
          pero dejarás de ser responsable.
        </p>
        <Inline gap={2} wrap={false} align="stretch">
          <Button variant="outline" onClick={() => setConfirmarDevolucion(false)}>
            Cancelar
          </Button>
          <Button
            onClick={() => {
              setConfirmarDevolucion(false);
              onDevolver();
            }}
            disabled={accionEnCurso !== null}
          >
            Devolver al pool
          </Button>
        </Inline>
      </Modal>
    </div>
  );
}
