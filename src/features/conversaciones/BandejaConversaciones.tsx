import { useNavigate, useSearch } from '@tanstack/react-router';
import { MessageSquare } from 'lucide-react';
import { Alert, EmptyState } from '@ai27-tech/ui';
import { BloqueError } from '@/components/feedback/BloqueError';
import {
  ErrorConversacionNoDisponible,
  ErrorSinAccesoConversacion,
} from '@/lib/api/conversaciones';
import { useSession } from '@/context/SessionContext';
import { puede } from '@/lib/permisos';
import { useTrabajoBandeja, type OrigenConversaciones } from './useTrabajoBandeja';
import { useNombresCliente } from './useNombresCliente';
import { useConversacion } from './useConversacion';
import { ConversacionesLayout } from './ConversacionesLayout';
import { ListaTrabajo } from './ListaTrabajo';
import { PanelConversacion } from './PanelConversacion';
import { SkeletonConversacion } from './SkeletonsConversaciones';
import estilos from './conversaciones.module.css';

/**
 * Bandeja de conversaciones del viaje (`ejecutivo`; SUP y COO en solo lectura). La conversación
 * abierta viaja en `?conversacion=` de `/conversaciones`.
 */
export function BandejaConversaciones() {
  const navigate = useNavigate();
  const search = useSearch({ from: '/_private/conversaciones' });
  // Cadena vacía = cerrar la conversación abierta (botón "Volver" en pantallas angostas).
  const seleccionar = (next: string) =>
    void (navigate as unknown as (options: { search: Record<string, string> }) => Promise<void>)({
      search: next ? { conversacion: next } : {},
    });
  return (
    <BandejaConversacionesBase
      origen="viaje"
      conversacionId={search.conversacion}
      onSeleccionar={seleccionar}
    />
  );
}

interface BandejaConversacionesBaseProps {
  /** De dónde sale el trabajo: el viaje (`ejecutivo`) o la solicitud (`cotizacion`). */
  readonly origen: OrigenConversaciones;
  readonly conversacionId: string | undefined;
  /** Abre la conversación `id`; cadena vacía la cierra y regresa a la lista. */
  readonly onSeleccionar: (id: string) => void;
  /** La página ya pone su encabezado encima (solicitudes): el layout descuenta su alto. */
  readonly sinEncabezado?: boolean;
}

/**
 * Bandeja y panel de conversación, sin saber de rutas. Lo usan el viaje (`/conversaciones`) y la
 * solicitud (`/solicitudes?vista=conversaciones`): el reclamo, la respuesta y la lectura son el
 * mismo mecanismo (DEC-148 #31). Qué rol opera lo decide la capacidad de cada origen.
 *
 * Pantalla dedicada de dos paneles (`ConversacionesLayout`): la lista en la parte media y la
 * conversación elegida en una columna a la derecha. En pantallas angostas se muestra un panel a la vez.
 */
export function BandejaConversacionesBase({
  origen,
  conversacionId: id,
  onSeleccionar: seleccionar,
  sinEncabezado = false,
}: BandejaConversacionesBaseProps) {
  const { usuario } = useSession();
  const bandeja = useTrabajoBandeja(origen);
  // El listado de clientes es de cualquier rol interno (tracer.48): todos resuelven el nombre.
  const nombres = useNombresCliente(puede(usuario?.rol, 'clientes.listar'));
  // Marcar atendida y los recibos son del responsable (ejecutivo; cotizacion en solicitudes).
  // El administrador interviene en solicitudes y puede registrar recibos ahí, pero no atiende.
  const puedeAtender = puede(usuario?.rol, 'conversacion.atender');
  const registrarRecibos =
    origen === 'solicitud' ? puede(usuario?.rol, 'solicitud.conversacion') : puedeAtender;
  const detalle = useConversacion(id, { registrarRecibos });
  const capacidadOperar = origen === 'solicitud' ? 'solicitud.conversacion' : 'conversacion.operar';
  // Transferir solo existe en la solicitud: el destino es el id del sujeto (DEC-148 #74). En el
  // viaje sería el `sub` del destinatario, que el panel no conoce (DT-28).
  const puedeTransferir = origen === 'solicitud' && puede(usuario?.rol, 'solicitud.transferir');
  // En la solicitud reclama solo `cotizacion`; `mensajeria` responde 403 al administrador.
  const rolReclama =
    origen === 'solicitud' ? puede(usuario?.rol, 'solicitud.conversacion.reclamar') : true;
  // Quien opera la solicitud sin poder reclamarla es el administrador por herencia (DEC-148 #20):
  // envía y transfiere sin reclamo propio, y `mensajeria` lo audita (#47). En el viaje nada cambia:
  // el administrador opera con reclamo propio (DEC-152 #11).
  const rolInterviene =
    origen === 'solicitud' && puede(usuario?.rol, 'solicitud.conversacion.intervenir');
  const panelVisible = Boolean(detalle.conversacion && !detalle.cargando);
  // Con encabezado de página encima (solicitudes), la lista solo se titula 'Conversaciones'.
  const titulo = sinEncabezado
    ? 'Conversaciones'
    : origen === 'solicitud'
      ? 'Conversaciones de solicitudes'
      : 'Bandeja de conversaciones';
  const idUsuario = usuario?.id ?? '';
  return (
    <ConversacionesLayout
      titulo={titulo}
      total={bandeja.cargando ? undefined : bandeja.items.length}
      hayMas={Boolean(bandeja.cursor)}
      abierta={Boolean(id)}
      bajoEncabezado={sinEncabezado}
      onVolver={() => seleccionar('')}
      lista={
        <ListaTrabajo
          items={bandeja.items}
          sujetoId={idUsuario}
          nombres={nombres}
          {...(id ? { seleccionada: id } : {})}
          onSelect={seleccionar}
          onMas={() => void bandeja.cargarMas()}
          hayMas={Boolean(bandeja.cursor)}
          cargando={bandeja.cargando}
          cargandoMas={bandeja.cargandoMas}
          error={bandeja.error}
          reintentar={() => void bandeja.reintentar()}
          // Con el panel abierto, su banner ya avisa la desactualización (sin duplicarla).
          desactualizada={bandeja.desactualizada && !panelVisible}
          actualizadoEn={bandeja.actualizadoEn}
        />
      }
      detalle={
        panelVisible && detalle.conversacion ? (
          <PanelConversacion
            conversacion={detalle.conversacion}
            nombreCliente={nombres[detalle.conversacion.cliente_id]}
            mensajes={detalle.mensajes}
            sujetoId={idUsuario}
            soloLectura={!puede(usuario?.rol, capacidadOperar)}
            puedeAtender={puedeAtender}
            borrador={detalle.borrador}
            setBorrador={detalle.setBorrador}
            enviando={detalle.enviando}
            accionEnCurso={detalle.accionEnCurso}
            error={detalle.error}
            desactualizada={detalle.desactualizada || bandeja.desactualizada}
            actualizadoEn={detalle.actualizadoEn ?? bandeja.actualizadoEn}
            hayMensajesAnteriores={detalle.hayMensajesAnteriores}
            cargandoAnteriores={detalle.cargandoAnteriores}
            onCargarAnteriores={() => void detalle.cargarAnteriores()}
            onEnviar={(texto) => void detalle.enviar(texto)}
            onReclamar={() => void detalle.reclamar()}
            onDevolver={() => void detalle.devolver()}
            onAtendida={() => void detalle.atendida()}
            {...(puedeTransferir ? { onTransferir: detalle.transferir } : {})}
            rolReclama={rolReclama}
            rolInterviene={rolInterviene}
          />
        ) : detalle.error ? (
          <div className={estilos.detalleVacio}>
            {/* 404 y 403 son la respuesta, no un fallo pasajero: sin reintento. */}
            {detalle.error instanceof ErrorConversacionNoDisponible ||
            detalle.error instanceof ErrorSinAccesoConversacion ? (
              <Alert variant="danger">{detalle.error.message}</Alert>
            ) : (
              <BloqueError
                mensaje={detalle.error.message}
                onReintentar={() => void detalle.recargar()}
              />
            )}
          </div>
        ) : id ? (
          // Carga: el skeleton llena el panel con la forma de la conversación.
          <SkeletonConversacion />
        ) : (
          <div className={estilos.detalleVacio}>
            <EmptyState
              size="sm"
              icon={<MessageSquare />}
              title="Selecciona una conversación para leerla."
            />
          </div>
        )
      }
    />
  );
}
