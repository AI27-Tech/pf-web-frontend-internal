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
import { Button, Card, CardBody, Grid, Inline, Modal, Section, Stack } from '@ai27-tech/ui';

import { useSession } from '@/context/SessionContext';
import { ContenedorAvisos, useAvisos } from '@/lib/avisos';
import { puede } from '@/lib/permisos';

import { BitacoraLista } from './bitacora/BitacoraLista';
import { useNotaBitacora } from './bitacora/useNotaBitacora';
import { EstadiasTabla } from './estadias/EstadiasTabla';
import { useEstadias } from './estadias/useEstadias';
import { useNavigate } from '@tanstack/react-router';
import { SinPermiso, TarjetaEstado } from '@/components/estados';
import { DelegacionSesion } from './estadosPantalla';
import { ViajeNoEncontrado } from '../ViajeNoEncontrado';
import { EstadiaForm } from './EstadiaForm';
import { ETIQUETA_MOTIVO } from './etiquetas';
import { IncidenciaForm } from './IncidenciaForm';
import { IncidenciasLista } from './incidencias/IncidenciasLista';
import { ResolucionForm } from './incidencias/ResolucionForm';
import { useIncidencias } from './incidencias/useIncidencias';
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
  const navigate = useNavigate();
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
  const {
    incidenciaAbierta,
    setIncidenciaAbierta,
    incidenciaAResolver,
    setIncidenciaAResolver,
    abrirIncidencia,
    confirmarResolucion,
  } = useIncidencias(h, avisar, avisarFallo);

  // Req: delegación de sesión no autorizada antes del error genérico.
  if (h.esNoAutorizado) {
    return <DelegacionSesion />;
  }

  if (h.esProhibido) {
    return (
      <TarjetaEstado>
        <SinPermiso descripcion="No tienes permiso para ver el histórico de este viaje." />
      </TarjetaEstado>
    );
  }

  if (h.esNoEncontrado) {
    return (
      <ViajeNoEncontrado
        accion={
          <Button
            variant="secondary"
            type="button"
            onClick={() => void navigate({ to: '/viajes' })}
          >
            Volver a viajes
          </Button>
        }
      />
    );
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
                <BitacoraLista
                  estado={h.bitacora}
                  accionVacio={
                    puedeRegistrarNota ? (
                      <Button
                        variant="primary"
                        size="sm"
                        type="button"
                        onClick={() => setNotaAbierta(true)}
                      >
                        Nueva nota
                      </Button>
                    ) : undefined
                  }
                />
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
                  accionVacio={
                    puedeAbrirIncidencia ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        type="button"
                        onClick={() => setIncidenciaAbierta(true)}
                      >
                        Marcar incidencia
                      </Button>
                    ) : undefined
                  }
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
                accionVacio={
                  puedeOperarEstadia ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      type="button"
                      onClick={() => setEstadiaAbierta(true)}
                    >
                      Abrir estadía
                    </Button>
                  ) : undefined
                }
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
