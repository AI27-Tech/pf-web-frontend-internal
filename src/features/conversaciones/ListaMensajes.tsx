// BRECHA-UI: burbujas, separador de día y lectura de chat propios; la librería tiene MessageBubble/MessageList por evaluar (BRECHAS-UI #4).
import { Fragment, useEffect, useRef } from 'react';
import { EmptyState } from '@ai27-tech/ui';
import { EnlaceAccion } from '@/components/acciones/EnlaceAccion';
import type { Mensaje } from '@/lib/contracts/conversaciones';
import estilos from './conversaciones.module.css';

interface ListaMensajesProps {
  /** Conversación abierta: al cambiar, la lista vuelve al final. */
  conversacionId: string;
  mensajes: Mensaje[];
  sujetoId: string;
  hayMensajesAnteriores: boolean;
  cargandoAnteriores: boolean;
  onCargarAnteriores: () => void;
}

const LOCALE = 'es-MX';

/** «Lunes, 9 de noviembre». */
function etiquetaDia(fecha: Date): string {
  const texto = fecha.toLocaleDateString(LOCALE, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** «08:05 a.m.». */
function etiquetaHora(fecha: Date): string {
  return fecha.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
}

/**
 * Mensajes en el orden recibido (por `secuencia`), con scroll propio. Cada mensaje lleva su hora
 * arriba de la burbuja; al cambiar de día se inserta el separador con la fecha.
 */
export function ListaMensajes({
  conversacionId,
  mensajes,
  sujetoId,
  hayMensajesAnteriores,
  cargandoAnteriores,
  onCargarAnteriores,
}: ListaMensajesProps) {
  const listaRef = useRef<HTMLDivElement>(null);
  // Al abrir una conversación o llegar un mensaje nuevo, baja al final. Cargar mensajes
  // anteriores cambia el primero, no el último, así que no mueve la lectura.
  const ultimaSecuencia = mensajes.length ? mensajes[mensajes.length - 1]?.secuencia : undefined;
  useEffect(() => {
    const lista = listaRef.current;
    if (lista) lista.scrollTop = lista.scrollHeight;
  }, [conversacionId, ultimaSecuencia]);

  let diaAnterior = '';
  return (
    <div
      ref={listaRef}
      className={estilos.mensajes}
      role="log"
      aria-live="polite"
      aria-label="Mensajes de la conversación"
    >
      {hayMensajesAnteriores && (
        <div className={estilos.anteriores}>
          <EnlaceAccion onClick={onCargarAnteriores} disabled={cargandoAnteriores}>
            {cargandoAnteriores ? 'Cargando historial...' : 'Cargar mensajes anteriores'}
          </EnlaceAccion>
        </div>
      )}
      {mensajes.length ? (
        mensajes.map((mensaje) => {
          // Como en la referencia, dos colores: el equipo AI27 (azul, a la derecha) y el cliente
          // (gris, a la izquierda). Del equipo, quien no soy yo lleva su alias.
          const delCliente = mensaje.audiencia_autor === 'Cliente';
          const propio = !delCliente && mensaje.actor_real === sujetoId;
          const fecha = new Date(mensaje.creado_en);
          const dia = fecha.toDateString();
          const cambioDeDia = dia !== diaAnterior;
          diaAnterior = dia;
          return (
            <Fragment key={mensaje.secuencia}>
              {cambioDeDia && <div className={estilos.dia}>{etiquetaDia(fecha)}</div>}
              <div
                className={`${estilos.mensaje} ${delCliente ? estilos.mensajeCliente : estilos.mensajeEquipo}`}
              >
                <span className={estilos.mensajeMeta}>
                  {!propio && !delCliente && `${mensaje.alias_mostrado} · `}
                  <time dateTime={mensaje.creado_en}>{etiquetaHora(fecha)}</time>
                </span>
                <article
                  className={`${estilos.burbuja} ${delCliente ? estilos.burbujaCliente : estilos.burbujaEquipo}`}
                >
                  <p className={estilos.burbujaTexto}>{mensaje.cuerpo}</p>
                </article>
              </div>
            </Fragment>
          );
        })
      ) : (
        <EmptyState size="sm" title="No hay mensajes todavía." />
      )}
    </div>
  );
}
