/*
 * Diálogos de las acciones sobre una solicitud (M14, Requirement 15).
 *
 * Cada diálogo captura lo que pide el contrato, valida lo mínimo en cliente (campos obligatorios y
 * formato) y deja que el `bff` decida el resto: el servidor aplica el estado de origen, la
 * vigencia del pago y el rol, y su rechazo se explica con `mensajeErrorSolicitud`. Un error
 * conserva lo capturado y no cierra el diálogo.
 */
import { useState, type ReactNode } from 'react';
import {
  Alert,
  Button,
  DateInput,
  DateTimeInput,
  FormField,
  Input,
  Modal,
  Stack,
  Textarea,
} from '@ai27-tech/ui';
import { useSession } from '@/context/SessionContext';
import type { Solicitud } from '@/lib/contracts/solicitudes';
import type { AccionSolicitud } from './afordancias';
import {
  aFechaPanel,
  aHoraDeParedPanel,
  desdeHoraDeParedPanel,
  formatearFecha,
  formatearFechaHora,
} from '@/lib/fechas';
import { esFechaPasada } from './estados';
import { mensajeErrorSolicitud } from './mensajes';
import { useAccionesSolicitud } from './useSolicitudes';

interface DialogoBaseProps {
  readonly solicitud: Solicitud;
  readonly abierto: boolean;
  readonly onCerrar: () => void;
  /** Se llama al terminar bien, con el texto del aviso y la solicitud ya actualizada. */
  readonly onHecho: (accion: AccionSolicitud, texto: string, solicitud: Solicitud) => void;
}

interface MarcoProps {
  readonly titulo: string;
  readonly textoConfirmar: string;
  readonly variante?: 'primary' | 'danger';
  readonly abierto: boolean;
  readonly enviando: boolean;
  readonly puedeConfirmar: boolean;
  readonly error: string | null;
  readonly onCerrar: () => void;
  readonly onConfirmar: () => void;
  readonly children: ReactNode;
}

function Marco({
  titulo,
  textoConfirmar,
  variante = 'primary',
  abierto,
  enviando,
  puedeConfirmar,
  error,
  onCerrar,
  onConfirmar,
  children,
}: MarcoProps) {
  return (
    <Modal
      open={abierto}
      onClose={() => {
        if (!enviando) onCerrar();
      }}
      title={titulo}
      closeOnEsc={!enviando}
      closeOnOverlayClick={!enviando}
      showCloseButton={!enviando}
      footer={
        <>
          <Button variant="outline" onClick={onCerrar} disabled={enviando}>
            Cancelar
          </Button>
          <Button variant={variante} onClick={onConfirmar} disabled={!puedeConfirmar || enviando}>
            {enviando ? 'Enviando...' : textoConfirmar}
          </Button>
        </>
      }
    >
      <Stack gap={3}>
        {children}
        {error && <Alert variant="danger">{error}</Alert>}
      </Stack>
    </Modal>
  );
}

/** Ejecuta una mutación y reparte el resultado: éxito cierra y avisa, fallo se explica. */
function useEnvio(
  accion: AccionSolicitud,
  { onCerrar, onHecho }: DialogoBaseProps,
  textoExito: string,
) {
  const rol = useSession().usuario?.rol;
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const enviar = async (peticion: () => Promise<Solicitud>) => {
    if (enviando) return;
    setError(null);
    setEnviando(true);
    try {
      const actualizada = await peticion();
      onCerrar();
      onHecho(accion, textoExito, actualizada);
    } catch (fallo) {
      setError(mensajeErrorSolicitud(fallo, accion, rol));
    } finally {
      setEnviando(false);
    }
  };
  return { error, enviando, enviar };
}

/* -------------------------------------------------------------------------- */

export function DialogoAprobar(props: DialogoBaseProps) {
  const { solicitud, abierto, onCerrar } = props;
  const acciones = useAccionesSolicitud(solicitud.id);
  const { error, enviando, enviar } = useEnvio(
    'aprobar',
    props,
    'Solicitud aprobada. El viaje ya existe.',
  );
  return (
    <Marco
      titulo="Aprobar solicitud"
      textoConfirmar="Aprobar"
      abierto={abierto}
      enviando={enviando}
      puedeConfirmar
      error={error}
      onCerrar={onCerrar}
      onConfirmar={() => void enviar(() => acciones.aprobar.mutateAsync())}
    >
      <p>
        Al aprobar se crea el viaje con el mismo identificador y queda listo para asignar escolta.
        Fecha y hora del servicio:{' '}
        <strong>{formatearFechaHora(solicitud.fecha_hora_servicio)}</strong>.
      </p>
    </Marco>
  );
}

/** Motivo obligatorio: lo usan el rechazo y la reversa del pago. */
function DialogoMotivo({
  accion,
  titulo,
  textoConfirmar,
  textoExito,
  descripcion,
  etiqueta,
  ...props
}: DialogoBaseProps & {
  readonly accion: 'rechazar' | 'revertirPago';
  readonly titulo: string;
  readonly textoConfirmar: string;
  readonly textoExito: string;
  readonly descripcion: string;
  readonly etiqueta: string;
}) {
  const { solicitud, abierto, onCerrar } = props;
  const acciones = useAccionesSolicitud(solicitud.id);
  const { error, enviando, enviar } = useEnvio(accion, props, textoExito);
  const [motivo, setMotivo] = useState('');
  const limpio = motivo.trim();
  return (
    <Marco
      titulo={titulo}
      textoConfirmar={textoConfirmar}
      variante="danger"
      abierto={abierto}
      enviando={enviando}
      puedeConfirmar={limpio.length > 0}
      error={error}
      onCerrar={onCerrar}
      onConfirmar={() =>
        void enviar(() =>
          accion === 'rechazar'
            ? acciones.rechazar.mutateAsync({ motivo: limpio })
            : acciones.revertir.mutateAsync({ motivo: limpio }),
        )
      }
    >
      <p>{descripcion}</p>
      <FormField label={etiqueta} htmlFor={`motivo-${accion}`} required>
        <Textarea
          id={`motivo-${accion}`}
          rows={3}
          value={motivo}
          onChange={(evento) => setMotivo(evento.target.value)}
          disabled={enviando}
        />
      </FormField>
    </Marco>
  );
}

export function DialogoRechazar(props: DialogoBaseProps) {
  return (
    <DialogoMotivo
      {...props}
      accion="rechazar"
      titulo="Rechazar solicitud"
      textoConfirmar="Rechazar"
      textoExito="Solicitud rechazada."
      descripcion="La solicitud pasa a rechazada por AI27 y no se crea viaje. El cliente ve el motivo."
      etiqueta="Motivo del rechazo"
    />
  );
}

export function DialogoRevertirPago(props: DialogoBaseProps) {
  // BRECHA-CONTRATO: bff.yaml (tracer.48, `revertirPago`) aún dice que revertir con la vigencia
  // terminada está "pendiente de decisión (ADR 38)". DEC-148 #63 ya lo resolvió y `operacion`
  // (pf-op-m, `internal/solicitudes/pago.go`, `RevertirPago`) lo aplica: queda en `COTIZADO` y el
  // vencimiento automático la pasa a `VENCIDA` en su siguiente corrida. El texto sigue a DEC-148.
  return (
    <DialogoMotivo
      {...props}
      accion="revertirPago"
      titulo="Revertir pago"
      textoConfirmar="Revertir pago"
      textoExito="Pago revertido. La solicitud volvió a cotizada."
      descripcion="Úsalo cuando el pago se confirmó por error. La solicitud regresa a cotizada y sale de la bandeja del Jefe Operativo. Si la vigencia de la cotización ya terminó, pasará a vencida en la siguiente corrida del vencimiento automático."
      etiqueta="Motivo de la reversa"
    />
  );
}

/* -------------------------------------------------------------------------- */

/**
 * Importe como decimal en texto, sin signo ni separador de miles (contrato `Monto`). El cero se
 * acepta (clientes con contrato prepagado) y un negativo no entra: no hay signo en el patrón.
 */
const FORMATO_MONTO = /^\d+(\.\d+)?$/;

/** Única moneda que acepta `operacion` (DEC-148 #62): la pantalla la fija, sin selector. */
const MONEDA = 'MXN';

const TEXTO_FECHA_PASADA = 'La fecha y hora del servicio debe ser posterior a este momento.';

export function DialogoCotizar(props: DialogoBaseProps) {
  const { solicitud, abierto, onCerrar } = props;
  const recotiza = solicitud.estado === 'COTIZADO';
  const acciones = useAccionesSolicitud(solicitud.id);
  const { error, enviando, enviar } = useEnvio(
    'cotizar',
    props,
    recotiza ? 'Recotización enviada.' : 'Cotización enviada.',
  );
  const previa = solicitud.cotizacion;
  const [monto, setMonto] = useState(previa?.monto ?? '');
  const [fecha, setFecha] = useState(
    aHoraDeParedPanel(previa?.fecha_hora_servicio ?? solicitud.fecha_hora_servicio),
  );
  const [notas, setNotas] = useState(previa?.notas ?? '');

  const montoLimpio = monto.trim();
  const errorMonto =
    montoLimpio.length > 0 && !FORMATO_MONTO.test(montoLimpio)
      ? 'Escribe el importe con números y, si hace falta, punto decimal.'
      : undefined;
  const errorFecha = esFechaPasada(fecha) ? TEXTO_FECHA_PASADA : undefined;
  const completo = FORMATO_MONTO.test(montoLimpio) && fecha.length > 0 && !errorFecha;

  return (
    <Marco
      titulo={recotiza ? 'Recotizar solicitud' : 'Cotizar solicitud'}
      textoConfirmar={recotiza ? 'Enviar recotización' : 'Enviar cotización'}
      abierto={abierto}
      enviando={enviando}
      puedeConfirmar={completo}
      error={error}
      onCerrar={onCerrar}
      onConfirmar={() =>
        void enviar(() =>
          acciones.cotizar.mutateAsync({
            monto: montoLimpio,
            moneda: MONEDA,
            fecha_hora_servicio: desdeHoraDeParedPanel(fecha),
            ...(notas.trim() ? { notas: notas.trim() } : {}),
          }),
        )
      }
    >
      <p>
        La cotización vale 15 días desde que se envía. Argos no valida la disponibilidad de
        unidades: consúltala con el Jefe Operativo.
      </p>
      <FormField label="Monto" htmlFor="cotizacion-monto" error={errorMonto} required>
        <Input
          id="cotizacion-monto"
          inputMode="decimal"
          value={monto}
          onChange={(evento) => setMonto(evento.target.value)}
          disabled={enviando}
        />
      </FormField>
      <p>
        Moneda: <strong>{MONEDA}</strong>
      </p>
      <FormField label="Fecha y hora del servicio" error={errorFecha} required>
        <DateTimeInput value={fecha} onChange={setFecha} disabled={enviando} />
      </FormField>
      <FormField label="Notas" htmlFor="cotizacion-notas">
        <Textarea
          id="cotizacion-notas"
          rows={3}
          value={notas}
          onChange={(evento) => setNotas(evento.target.value)}
          disabled={enviando}
        />
      </FormField>
    </Marco>
  );
}

export function DialogoReprogramar(props: DialogoBaseProps) {
  const { solicitud, abierto, onCerrar } = props;
  const acciones = useAccionesSolicitud(solicitud.id);
  const { error, enviando, enviar } = useEnvio('reprogramar', props, 'Fecha y hora reprogramada.');
  const [fecha, setFecha] = useState(aHoraDeParedPanel(solicitud.fecha_hora_servicio));
  const [motivo, setMotivo] = useState('');
  const errorFecha = esFechaPasada(fecha) ? TEXTO_FECHA_PASADA : undefined;
  return (
    <Marco
      titulo="Reprogramar solicitud"
      textoConfirmar="Reprogramar"
      abierto={abierto}
      enviando={enviando}
      puedeConfirmar={fecha.length > 0 && !errorFecha && motivo.trim().length > 0}
      error={error}
      onCerrar={onCerrar}
      onConfirmar={() =>
        void enviar(() =>
          acciones.reprogramar.mutateAsync({
            fecha_hora_servicio: desdeHoraDeParedPanel(fecha),
            motivo: motivo.trim(),
          }),
        )
      }
    >
      <p>
        Acuerda la nueva fecha con el cliente en la conversación de la solicitud. No hay pago nuevo
        ni cambio de estado.
      </p>
      <FormField label="Nueva fecha y hora del servicio" error={errorFecha} required>
        <DateTimeInput value={fecha} onChange={setFecha} disabled={enviando} />
      </FormField>
      <FormField label="Motivo de la reprogramación" htmlFor="reprogramacion-motivo" required>
        <Textarea
          id="reprogramacion-motivo"
          rows={3}
          value={motivo}
          onChange={(evento) => setMotivo(evento.target.value)}
          disabled={enviando}
        />
      </FormField>
    </Marco>
  );
}

export function DialogoConfirmarPago(props: DialogoBaseProps) {
  const { solicitud, abierto, onCerrar } = props;
  const acciones = useAccionesSolicitud(solicitud.id);
  const { error, enviando, enviar } = useEnvio(
    'confirmarPago',
    props,
    'Pago confirmado. La solicitud pasó al Jefe Operativo.',
  );
  const [fechaPago, setFechaPago] = useState('');
  const [referencia, setReferencia] = useState('');
  // Vigencia de la última cotización: desde el día de su entrega hasta su último día, ambos
  // incluidos (contrato `PagoEntrada.fecha_pago`, DEC-148 #34 y #43). El servidor cuenta el día de
  // entrega en `America/Mexico_City`; aquí se usa la misma zona (DEC-156 #6) y el servidor decide.
  const desde = aFechaPanel(solicitud.cotizacion?.entregada_en);
  const hasta = solicitud.cotizacion?.vigente_hasta ?? '';
  // Se confirma un pago que ya ocurrió: la fecha no puede ser futura aunque la vigencia siga
  // abierta. El tope es el menor entre el fin de la vigencia y hoy (zona del panel).
  const hoy = aFechaPanel(new Date());
  const tope = hasta && hasta < hoy ? hasta : hoy;
  return (
    <Marco
      titulo="Confirmar pago"
      textoConfirmar="Confirmar pago"
      abierto={abierto}
      enviando={enviando}
      puedeConfirmar={fechaPago.length > 0}
      error={error}
      onCerrar={onCerrar}
      onConfirmar={() =>
        void enviar(() =>
          acciones.confirmar.mutateAsync({
            fecha_pago: fechaPago,
            ...(referencia.trim() ? { referencia: referencia.trim() } : {}),
          }),
        )
      }
    >
      {solicitud.estado === 'VENCIDA' && (
        <Alert variant="warning">
          La cotización venció. Un pago hecho dentro de la vigencia se acepta como excepción, una
          sola vez por solicitud, y queda en el histórico.
        </Alert>
      )}
      <p>
        El pago ocurre fuera de Argos. Confirma aquí que el cliente pagó.
        {desde && hasta
          ? ` La fecha del pago debe caer en la vigencia: del ${formatearFecha(desde)} al ${formatearFecha(hasta)}, ambos incluidos.`
          : ''}
      </p>
      <FormField label="Fecha del pago" required>
        <DateInput
          value={fechaPago}
          onChange={setFechaPago}
          {...(desde ? { min: desde } : {})}
          max={tope}
          displayFormat="AAAA Mmm DD"
          disabled={enviando}
        />
      </FormField>
      <FormField label="Referencia" htmlFor="pago-referencia">
        <Input
          id="pago-referencia"
          value={referencia}
          onChange={(evento) => setReferencia(evento.target.value)}
          disabled={enviando}
        />
      </FormField>
    </Marco>
  );
}
