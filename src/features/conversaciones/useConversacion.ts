import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/context/SessionContext';
import {
  ErrorConversacionSoloLectura,
  enviarMensaje,
  listarMensajes,
  obtenerConversacion,
  reclamarConversacion,
  liberarReclamo,
  marcarAtendida,
  registrarReciboLeido,
  transferirConversacion,
} from '@/lib/api/conversaciones';
import type { Conversacion, Mensaje } from '@/lib/contracts/conversaciones';
import { ApiError } from '@/lib/api/errors';
import { CONVERSACIONES_POLLING_MS } from '@/lib/constants';
import { aplicarMensajes } from './aplicarCambios';
import { CLAVE_BANDEJAS_CONVERSACIONES, claveDetalleConversacion } from './claves';

export type AccionEnCurso = 'reclamar' | 'devolver' | 'atendida' | 'transferir';

export interface OpcionesConversacion {
  /**
   * Si el rol puede registrar el recibo de lectura. El administrador no lo registra en chats de
   * viaje: el servidor responde 403 (bff tracer.48, DEC-152 #11). Por omisión sí.
   */
  readonly registrarRecibos?: boolean;
}

/** Lo que guarda la caché por conversación: el detalle y los mensajes ya leídos. */
interface EstadoConversacion {
  readonly conversacion: Conversacion;
  readonly mensajes: Mensaje[];
  readonly hayMensajesAnteriores: boolean;
}

const SIN_MENSAJES: Mensaje[] = [];

/** Un error de acción atado a la conversación en que ocurrió: al cambiar de conversación se descarta. */
interface ErrorDeConversacion {
  readonly id: string;
  readonly error: Error;
  /** Solo del historial: lectura (`dataUpdatedAt`) en la que ocurrió; una lectura nueva lo descarta. */
  readonly lectura?: number;
}

export function useConversacion(id: string | undefined, opciones: OpcionesConversacion = {}) {
  const { registrarRecibos = true } = opciones;
  const { sesion } = useSession();
  const token = sesion?.accessToken ?? '';
  const sujetoId = sesion?.usuario.id;
  const queryClient = useQueryClient();
  const clave = claveDetalleConversacion(id);

  const [cargandoAnteriores, setCargandoAnteriores] = useState(false);
  const [errorAnteriores, setErrorAnteriores] = useState<ErrorDeConversacion | null>(null);
  const [errorAccionEstado, setErrorAccion] = useState<ErrorDeConversacion | null>(null);
  const [borrador, setBorrador] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [accionEnCurso, setAccionEnCurso] = useState<AccionEnCurso | null>(null);
  // Clave de idempotencia pendiente y el texto al que pertenece.
  const clientMessageId = useRef<{ id: string; cuerpo: string } | null>(null);
  // Id de la conversación que respondió 409 `conversacion_solo_lectura`: se muestra en solo
  // lectura aunque el servidor aún la entregue `abierta`. Se descarta al cambiar de conversación.
  const [soloLecturaForzada, setSoloLecturaForzada] = useState<string | null>(null);
  const accionEnCursoRef = useRef<AccionEnCurso | null>(null);

  const iniciarAccion = useCallback((accion: AccionEnCurso) => {
    if (accionEnCursoRef.current) return false;
    accionEnCursoRef.current = accion;
    setAccionEnCurso(accion);
    return true;
  }, []);
  const finalizarAccion = useCallback(() => {
    accionEnCursoRef.current = null;
    setAccionEnCurso(null);
  }, []);

  // La primera lectura trae detalle y primera página. Cada ciclo de sondeo pide solo los mensajes
  // posteriores a la última secuencia conocida y el detalle, y los mezcla con la caché.
  const query = useQuery({
    queryKey: clave,
    enabled: Boolean(id),
    refetchInterval: CONVERSACIONES_POLLING_MS,
    queryFn: async (): Promise<EstadoConversacion> => {
      if (!id) throw new Error('Falta la conversación');
      const previo = queryClient.getQueryData<EstadoConversacion>(clave);
      if (!previo) {
        const [conversacion, pagina] = await Promise.all([
          obtenerConversacion(id, token),
          listarMensajes(id, token),
        ]);
        return { conversacion, mensajes: pagina.items, hayMensajesAnteriores: pagina.hay_mas };
      }
      const pagina = await listarMensajes(id, token, {
        despuesDe: previo.conversacion.ultima_secuencia,
      });
      const conversacion = await obtenerConversacion(id, token);
      // Se mezcla contra la caché vigente, no contra `previo`: si `cargarAnteriores` escribió
      // una página mientras este ciclo estaba en vuelo, se conserva.
      const actual = queryClient.getQueryData<EstadoConversacion>(clave) ?? previo;
      return {
        conversacion,
        mensajes: aplicarMensajes(actual.mensajes, pagina.items),
        hayMensajesAnteriores: actual.hayMensajesAnteriores,
      };
    },
  });

  const estado = query.data;
  const conversacion = estado?.conversacion;
  const mensajes = estado?.mensajes ?? SIN_MENSAJES;
  const hayMensajesAnteriores = estado?.hayMensajesAnteriores ?? false;

  // Recibo de lectura (Req 8.8): solo el reclamante activo y solo cuando avanza la
  // última secuencia leída. Las dependencias son primitivas: cada vuelta de polling
  // crea un objeto `conversacion` nuevo y no debe reenviar el recibo.
  const ultimaSecuenciaConversacion = conversacion?.ultima_secuencia;
  const esReclamanteActivo =
    conversacion?.reclamo_activo?.responsable_id !== undefined &&
    conversacion.reclamo_activo.responsable_id === sujetoId;
  const reciboEnviado = useRef<{ id: string; secuencia: number } | null>(null);
  useEffect(() => {
    if (
      !registrarRecibos ||
      !id ||
      !esReclamanteActivo ||
      ultimaSecuenciaConversacion === undefined
    ) {
      return;
    }
    const previo = reciboEnviado.current;
    if (previo?.id === id && previo.secuencia >= ultimaSecuenciaConversacion) return;
    reciboEnviado.current = { id, secuencia: ultimaSecuenciaConversacion };
    // El recibo no debe ocultar la conversación ni bloquear su lectura.
    void registrarReciboLeido(id, { hasta_secuencia: ultimaSecuenciaConversacion }, token).catch(
      () => undefined,
    );
  }, [esReclamanteActivo, id, registrarRecibos, token, ultimaSecuenciaConversacion]);

  const actualizarEstado = useCallback(
    (cambio: (previo: EstadoConversacion) => EstadoConversacion) => {
      queryClient.setQueryData<EstadoConversacion>(clave, (previo) =>
        previo ? cambio(previo) : previo,
      );
    },
    [clave, queryClient],
  );

  /** Refresca esta conversación y las bandejas: el reclamo o el estado pudieron cambiar. */
  const sincronizar = useCallback(async () => {
    void queryClient.invalidateQueries({ queryKey: CLAVE_BANDEJAS_CONVERSACIONES });
    await queryClient.refetchQueries({ queryKey: clave, exact: true });
  }, [clave, queryClient]);

  const cargarAnteriores = useCallback(async () => {
    const primero = mensajes[0];
    if (!id || !primero || !hayMensajesAnteriores || cargandoAnteriores) return;
    setCargandoAnteriores(true);
    setErrorAnteriores(null);
    try {
      const pagina = await listarMensajes(id, token, { antesDe: primero.secuencia });
      actualizarEstado((previo) => ({
        ...previo,
        mensajes: aplicarMensajes(previo.mensajes, pagina.items),
        hayMensajesAnteriores: pagina.hay_mas,
      }));
    } catch (e) {
      setErrorAnteriores({
        id,
        error: e instanceof Error ? e : new Error('No se pudo cargar el historial anterior'),
        lectura: queryClient.getQueryState(clave)?.dataUpdatedAt ?? 0,
      });
    } finally {
      setCargandoAnteriores(false);
    }
  }, [
    actualizarEstado,
    cargandoAnteriores,
    clave,
    hayMensajesAnteriores,
    id,
    mensajes,
    queryClient,
    token,
  ]);

  const falloAccion = useCallback(
    async (e: unknown) => {
      const accionError = e instanceof Error ? e : new Error('No se pudo completar la acción');
      // `mensajeria` ya cerró la ventana aunque el dato aún diga `abierta` (el barrido llega
      // después): la vista pasa a solo lectura sin esperar a que el servidor lo materialice.
      if (e instanceof ErrorConversacionSoloLectura && id) setSoloLecturaForzada(id);
      if (e instanceof ApiError && (e.status === 403 || e.status === 409)) await sincronizar();
      if (id) setErrorAccion({ id, error: accionError });
    },
    [id, sincronizar],
  );

  const reclamar = useCallback(async () => {
    if (!id || !conversacion || !iniciarAccion('reclamar')) return;
    try {
      await reclamarConversacion(id, { version_esperada: conversacion.version_reclamo }, token);
      await sincronizar();
      setErrorAccion(null);
    } catch (e) {
      await falloAccion(e);
    } finally {
      finalizarAccion();
    }
  }, [conversacion, falloAccion, finalizarAccion, id, iniciarAccion, sincronizar, token]);

  const devolver = useCallback(async () => {
    if (!id || !conversacion?.reclamo_activo || !iniciarAccion('devolver')) return;
    try {
      await liberarReclamo(id, conversacion.reclamo_activo.id, conversacion.version_reclamo, token);
      await sincronizar();
      setErrorAccion(null);
    } catch (e) {
      await falloAccion(e);
    } finally {
      finalizarAccion();
    }
  }, [conversacion, falloAccion, finalizarAccion, id, iniciarAccion, sincronizar, token]);

  const atendida = useCallback(async () => {
    if (!id || !conversacion || !iniciarAccion('atendida')) return;
    try {
      await marcarAtendida(id, { version_esperada: conversacion.version_reclamo }, token);
      await sincronizar();
      setErrorAccion(null);
    } catch (e) {
      await falloAccion(e);
    } finally {
      finalizarAccion();
    }
  }, [conversacion, falloAccion, finalizarAccion, id, iniciarAccion, sincronizar, token]);

  /**
   * Transfiere el reclamo a otro usuario de `cotizacion` (solo conversaciones de solicitud).
   * Devuelve el error para que lo muestre el diálogo, o `null` si salió bien. Ante `403` o
   * `409` recarga: el reclamo pudo cambiar.
   */
  const transferir = useCallback(
    async (destinoId: string, motivo: string): Promise<Error | null> => {
      if (!id || !conversacion?.reclamo_activo || !iniciarAccion('transferir')) {
        return new Error('No se pudo transferir la conversación');
      }
      try {
        await transferirConversacion(
          id,
          {
            version_esperada: conversacion.version_reclamo,
            responsable_destino_id: destinoId,
            ...(motivo ? { motivo } : {}),
          },
          token,
        );
        await sincronizar();
        setErrorAccion(null);
        return null;
      } catch (e) {
        if (e instanceof ApiError && (e.status === 403 || e.status === 409)) await sincronizar();
        return e instanceof Error ? e : new Error('No se pudo transferir la conversación');
      } finally {
        finalizarAccion();
      }
    },
    [conversacion, finalizarAccion, id, iniciarAccion, sincronizar, token],
  );

  const enviar = useCallback(
    async (cuerpo: string) => {
      const texto = cuerpo.trim();
      if (!id || !conversacion || !texto) return;
      setEnviando(true);
      // La clave de idempotencia es del envío de ESTE texto: si cambió, es otro mensaje.
      if (clientMessageId.current === null || clientMessageId.current.cuerpo !== texto) {
        clientMessageId.current = { id: crypto.randomUUID(), cuerpo: texto };
      }
      try {
        const message = await enviarMensaje(
          id,
          {
            client_message_id: clientMessageId.current.id,
            cuerpo: texto,
            // Siempre la versión vigente. El administrador que interviene en la solicitud sin
            // reclamo propio también la manda: `mensajeria` cae a la intervención auditada
            // cuando no es el responsable (DEC-148 #20, #47).
            version_reclamo_esperada: conversacion.version_reclamo,
          },
          token,
        );
        actualizarEstado((previo) => ({
          ...previo,
          mensajes: aplicarMensajes(previo.mensajes, [message]),
        }));
        // La bandeja muestra el último mensaje: que se entere sin esperar al sondeo.
        void queryClient.invalidateQueries({ queryKey: CLAVE_BANDEJAS_CONVERSACIONES });
        setBorrador('');
        clientMessageId.current = null;
        setErrorAccion(null);
      } catch (e) {
        // Un 4xx es definitivo (403, 409, 400...): reenviar con la misma clave no tiene sentido.
        // Red o 5xx conservan la clave para que el reintento sea idempotente.
        if (e instanceof ApiError && e.status !== undefined && e.status >= 400 && e.status < 500) {
          clientMessageId.current = null;
        }
        await falloAccion(e);
      } finally {
        setEnviando(false);
      }
    },
    [actualizarEstado, conversacion, falloAccion, id, queryClient, token],
  );

  const recargar = useCallback(async () => {
    setErrorAccion(null);
    await query.refetch();
  }, [query]);

  const conversacionVista = useMemo(
    () =>
      conversacion && soloLecturaForzada === conversacion.id && conversacion.estado === 'abierta'
        ? { ...conversacion, estado: 'solo_lectura' as const }
        : (conversacion ?? null),
    [conversacion, soloLecturaForzada],
  );

  const errorAccion =
    errorAccionEstado !== null && errorAccionEstado.id === id ? errorAccionEstado.error : null;
  const errorHistorial =
    errorAnteriores !== null &&
    errorAnteriores.id === id &&
    errorAnteriores.lectura === query.dataUpdatedAt
      ? errorAnteriores.error
      : null;

  return {
    conversacion: conversacionVista,
    mensajes,
    hayMensajesAnteriores,
    cargandoAnteriores,
    cargarAnteriores,
    cargando: Boolean(id) && query.isPending,
    error: errorAccion ?? errorHistorial ?? query.error,
    borrador,
    setBorrador,
    enviando,
    accionEnCurso,
    desactualizada: query.isError && estado !== undefined,
    actualizadoEn: estado ? new Date(query.dataUpdatedAt) : null,
    recargar,
    reclamar,
    devolver,
    atendida,
    transferir,
    enviar,
  };
}
