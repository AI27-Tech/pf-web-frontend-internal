/*
 * Vista del histórico append-only del viaje (E8-T13, tareas 5, 8, 10, 11).
 *
 * Propiedad probatoria: NO se renderiza ningún gesto de editar ni borrar. La
 * corrección de una incidencia es una nueva entrada (el cierre), nunca una
 * reescritura de la apertura. La duración de la estadía se deriva de
 * inicio/cierre y nunca se clasifica como "prolongada" (DEC-038).
 *
 * Las capturas (nota, estadía, incidencia) viven en modales. La bitácora y las
 * incidencias van en columnas; las estadías, en una tabla a ancho completo.
 */
import { useRef, useState } from 'react';

import {
  Badge,
  Button,
  Card,
  CardBody,
  Divider,
  EmptyState,
  Form,
  FormField,
  Grid,
  Inline,
  Modal,
  Section,
  Stack,
  Textarea,
} from '@ai27-tech/ui';

import { BloqueError } from '@/components/feedback/BloqueError';
import { useSession } from '@/context/SessionContext';
import { ContenedorAvisos, useAvisos } from '@/lib/avisos';
import { puede } from '@/lib/permisos';
import { formatearFechaHora } from '@/lib/fechas';
import {
  ErrorAutorizacionInsuficiente,
  ErrorCondicionYaAbierta,
  ErrorIncidenciaNoDisponible,
} from '@/lib/api/historicoViaje';
import type { Incidencia, IncidenciaEntrada } from '@/lib/contracts/historicoViaje';

import { BitacoraLista } from './bitacora/BitacoraLista';
import { useNotaBitacora } from './bitacora/useNotaBitacora';
import { CargaBloques } from './CargaBloques';
import { EstadiasTabla } from './estadias/EstadiasTabla';
import { useEstadias } from './estadias/useEstadias';
import { DelegacionSesion, SinPermiso, ViajeNoEncontrado } from './estadosPantalla';
import { EstadiaForm } from './EstadiaForm';
import { ETIQUETA_MOTIVO } from './etiquetas';
import { IncidenciaForm } from './IncidenciaForm';
import { NotaForm } from './NotaForm';
import { ID_NOTA_INCIDENCIA_EN_ATENCION, sufijoCantidad } from './presentacion';
import { useAvisarFallo } from './useAvisarFallo';
import { useHistoricoViaje } from './useHistoricoViaje';

export interface HistoricoViajeProps {
  readonly id: string;
}

export function HistoricoViaje({ id }: HistoricoViajeProps) {
  const { usuario } = useSession();
  const h = useHistoricoViaje(id);
  const { avisos, avisar, cerrar: cerrarAviso } = useAvisos();
  const avisarFallo = useAvisarFallo(avisar);
  const { notaAbierta, setNotaAbierta, registrarNota } = useNotaBitacora(h, avisar, avisarFallo);
  const {
    estadiaAbierta,
    setEstadiaAbierta,
    estadiaACerrar,
    setEstadiaACerrar,
    abrirEstadia,
    confirmarCierreEstadia,
  } = useEstadias(h, avisar, avisarFallo);
  const [incidenciaAResolver, setIncidenciaAResolver] = useState<Incidencia | null>(null);
  const [incidenciaAbierta, setIncidenciaAbierta] = useState(false);

  // Req: delegación de sesión no autorizada antes del error genérico.
  if (h.esNoAutorizado) {
    return <DelegacionSesion />;
  }

  if (h.esProhibido) {
    return <SinPermiso />;
  }

  if (h.esNoEncontrado) {
    return <ViajeNoEncontrado />;
  }

  // Cada gesto de escritura sale de su capacidad (M6); JO ve el histórico en solo lectura.
  const rol = usuario?.rol;
  const puedeCorregir = puede(rol, 'viaje.incidencia.resolver');
  const puedeRegistrarNota = puede(rol, 'viaje.bitacora.registrar');
  const puedeOperarEstadia = puede(rol, 'viaje.estadia.operar');
  const puedeAbrirIncidencia = puede(rol, 'viaje.incidencia.abrir');
  // El contrato admite una sola condición INCIDENCIA abierta por viaje (409
  // `condicion_ya_abierta`): con una `en_atencion`, marcar otra siempre se rechaza.
  const hayIncidenciaEnAtencion =
    h.incidencias.datos?.items.some((incidencia) => incidencia.estado === 'en_atencion') ?? false;

  const abrirIncidencia = async (entrada: IncidenciaEntrada) => {
    try {
      await h.abrirIncidencia(entrada);
      setIncidenciaAbierta(false);
      avisar('Incidencia marcada.', 'success');
    } catch (error) {
      if (error instanceof ErrorCondicionYaAbierta) {
        // Reenviar no cambia el resultado: el modal se cierra y la lista se relee (hook).
        setIncidenciaAbierta(false);
        avisar('Ya existe una incidencia abierta para este viaje.', 'error');
      } else {
        avisarFallo(error, 'No se pudo marcar la incidencia.');
      }
    }
  };

  const confirmarResolucion = async (resolucion: string) => {
    if (!incidenciaAResolver) return;
    try {
      await h.resolverIncidencia(incidenciaAResolver.id, { resolucion });
      setIncidenciaAResolver(null);
      avisar('Incidencia resuelta.', 'success');
    } catch (error) {
      if (error instanceof ErrorAutorizacionInsuficiente) {
        avisar('No tienes autorización para resolver incidencias.', 'error');
      } else if (error instanceof ErrorIncidenciaNoDisponible) {
        // El hook ya relee las incidencias; no se sale de la vista.
        avisar('La incidencia ya fue resuelta o no existe.', 'error');
      } else {
        avisar('No se pudo resolver la incidencia.', 'error');
      }
      setIncidenciaAResolver(null);
    }
  };

  return (
    <>
      <Stack gap={4}>
        <Grid minItemWidth="22rem" gap={4}>
          <Card style={{ height: '100%' }}>
            <CardBody>
              <Section
                title={`Bitácora${sufijoCantidad(h.bitacora.datos?.items.length)}`}
                divider
                actions={
                  puedeRegistrarNota ? (
                    <Button variant="primary" type="button" onClick={() => setNotaAbierta(true)}>
                      Nueva nota
                    </Button>
                  ) : undefined
                }
              >
                <BitacoraLista estado={h.bitacora} />
              </Section>
            </CardBody>
          </Card>

          <Card style={{ height: '100%' }}>
            <CardBody>
              <Section
                title={`Incidencias${sufijoCantidad(h.incidencias.datos?.items.length)}`}
                description={
                  puedeAbrirIncidencia && hayIncidenciaEnAtencion ? (
                    <span id={ID_NOTA_INCIDENCIA_EN_ATENCION}>
                      Ya hay una incidencia en atención. Para marcar otra, primero hay que
                      resolverla.
                    </span>
                  ) : undefined
                }
                divider
                actions={
                  puedeAbrirIncidencia ? (
                    <Button
                      variant="secondary"
                      type="button"
                      disabled={hayIncidenciaEnAtencion}
                      aria-describedby={
                        hayIncidenciaEnAtencion ? ID_NOTA_INCIDENCIA_EN_ATENCION : undefined
                      }
                      onClick={() => setIncidenciaAbierta(true)}
                    >
                      Marcar incidencia
                    </Button>
                  ) : undefined
                }
              >
                <IncidenciasLista
                  estado={h.incidencias}
                  puedeCorregir={puedeCorregir}
                  onResolver={setIncidenciaAResolver}
                />
              </Section>
            </CardBody>
          </Card>
        </Grid>

        <Card>
          <CardBody>
            <Section
              title={`Estadías${sufijoCantidad(h.estadias.datos?.items.length)}`}
              divider
              actions={
                puedeOperarEstadia ? (
                  <Button variant="secondary" type="button" onClick={() => setEstadiaAbierta(true)}>
                    Abrir estadía
                  </Button>
                ) : undefined
              }
            >
              <EstadiasTabla
                estado={h.estadias}
                onCerrar={puedeOperarEstadia ? setEstadiaACerrar : undefined}
              />
            </Section>
          </CardBody>
        </Card>
      </Stack>

      <Modal
        open={notaAbierta}
        onClose={() => setNotaAbierta(false)}
        title="Nueva nota de bitácora"
      >
        <NotaForm enviando={h.registrandoNota} onRegistrar={registrarNota} />
      </Modal>

      <Modal open={estadiaAbierta} onClose={() => setEstadiaAbierta(false)} title="Abrir estadía">
        <EstadiaForm enviando={h.abriendoEstadia} onAbrir={abrirEstadia} />
      </Modal>

      <Modal
        open={estadiaACerrar !== null}
        onClose={() => setEstadiaACerrar(null)}
        title="Cerrar estadía"
        size="sm"
      >
        {estadiaACerrar && (
          <Stack gap={4}>
            <p className="ui-text-body-sm" style={{ margin: 0, color: 'var(--ui-color-text)' }}>
              Se cerrará la estadía de {ETIQUETA_MOTIVO[estadiaACerrar.motivo]}. El cierre no se
              puede deshacer.
            </p>
            <Inline gap={2} justify="end" wrap={false}>
              <Button
                variant="secondary"
                type="button"
                onClick={() => setEstadiaACerrar(null)}
                disabled={h.cerrandoEstadia}
              >
                Cancelar
              </Button>
              <Button
                variant="primary"
                type="button"
                loading={h.cerrandoEstadia}
                disabled={h.cerrandoEstadia}
                onClick={() => void confirmarCierreEstadia()}
              >
                Cerrar estadía
              </Button>
            </Inline>
          </Stack>
        )}
      </Modal>

      <Modal
        open={incidenciaAbierta}
        onClose={() => setIncidenciaAbierta(false)}
        title="Marcar incidencia"
      >
        <IncidenciaForm enviando={h.abriendoIncidencia} onAbrir={abrirIncidencia} />
      </Modal>

      <Modal
        open={incidenciaAResolver !== null}
        onClose={() => setIncidenciaAResolver(null)}
        title="Resolver incidencia"
      >
        {incidenciaAResolver && (
          <ResolucionForm
            enviando={h.resolviendoIncidencia}
            onConfirmar={confirmarResolucion}
            onCancelar={() => setIncidenciaAResolver(null)}
          />
        )}
      </Modal>

      <ContenedorAvisos avisos={avisos} onCerrar={cerrarAviso} />
    </>
  );
}

/** Incidencias como bloques, igual que la bitácora. Resolver solo si el rol lo permite. */
function IncidenciasLista({
  estado,
  puedeCorregir,
  onResolver,
}: {
  readonly estado: ReturnType<typeof useHistoricoViaje>['incidencias'];
  readonly puedeCorregir: boolean;
  readonly onResolver: (incidencia: Incidencia) => void;
}) {
  if (estado.cargando) {
    return <CargaBloques recurso="incidencias" />;
  }
  if (estado.error) {
    return (
      <BloqueError
        mensaje="No se pudieron cargar las incidencias."
        onReintentar={estado.reintentar}
      />
    );
  }
  const items = estado.datos?.items ?? [];
  if (items.length === 0) {
    return <EmptyState size="sm" title="No hay incidencias registradas en este viaje." />;
  }
  return (
    <Stack gap={3}>
      {items.map((incidencia: Incidencia, indice) => {
        const resuelta = incidencia.estado === 'resuelta';
        return (
          <Stack key={incidencia.id} gap={3}>
            {indice > 0 && <Divider />}
            <Stack gap={1}>
              <Inline gap={2} align="center" wrap>
                <span className="ui-text-label-md" style={{ color: 'var(--ui-color-text)' }}>
                  {incidencia.tipo_interno}
                </span>
                <Badge variant={resuelta ? 'neutral' : 'warning'}>
                  {resuelta ? 'Resuelta' : 'En atención'}
                </Badge>
              </Inline>
              <p
                className="ui-text-body-xs"
                style={{ margin: 0, color: 'var(--ui-color-text-muted)' }}
              >
                Abierta en {formatearFechaHora(incidencia.abierta_en)}
                {incidencia.resuelta_en
                  ? ` · Resuelta en ${formatearFechaHora(incidencia.resuelta_en)}`
                  : ''}
              </p>
            </Stack>
            {!resuelta && puedeCorregir && (
              <Inline gap={0} wrap={false}>
                <Button
                  variant="secondary"
                  size="sm"
                  type="button"
                  onClick={() => onResolver(incidencia)}
                >
                  Resolver incidencia
                </Button>
              </Inline>
            )}
          </Stack>
        );
      })}
    </Stack>
  );
}

/** Formulario de resolución dentro del modal; resolución obligatoria (el contrato la exige). */
function ResolucionForm({
  enviando,
  onConfirmar,
  onCancelar,
}: {
  readonly enviando: boolean;
  readonly onConfirmar: (resolucion: string) => Promise<void>;
  readonly onCancelar: () => void;
}) {
  const [resolucion, setResolucion] = useState('');
  const [error, setError] = useState<string | null>(null);
  const envioEnCurso = useRef(false);

  const confirmar = async () => {
    if (envioEnCurso.current) return;
    const limpio = resolucion.trim();
    if (limpio.length === 0) {
      setError('Describe cómo se resolvió la incidencia.');
      return;
    }
    setError(null);
    envioEnCurso.current = true;
    try {
      await onConfirmar(limpio);
    } finally {
      envioEnCurso.current = false;
    }
  };

  return (
    <Form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void confirmar();
      }}
    >
      <Stack gap={3}>
        <FormField label="Resolución" required error={error ?? undefined}>
          <Textarea
            value={resolucion}
            onChange={(event) => {
              setResolucion(event.target.value);
              if (error) setError(null);
            }}
            disabled={enviando}
            rows={3}
            placeholder="Describe la resolución de la incidencia"
          />
        </FormField>
        <Inline gap={2} justify="end" wrap={false}>
          <Button variant="secondary" type="button" onClick={onCancelar} disabled={enviando}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" loading={enviando} disabled={enviando}>
            Confirmar resolución
          </Button>
        </Inline>
      </Stack>
    </Form>
  );
}
