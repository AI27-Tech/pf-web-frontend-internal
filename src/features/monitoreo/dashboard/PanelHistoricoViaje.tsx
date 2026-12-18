/*
 * Contenido del panel derecho del dashboard: el «Histórico del viaje» de solo lectura, con los
 * mismos datos y textos que la pestaña `HistoricoViaje`. Bitácora, incidencias y estadías, cada una
 * con sus botones (nueva nota, marcar o resolver incidencia, abrir o cerrar estadía), con los mismos
 * formularios, permisos y avisos que la pestaña. Un botón que no está disponible no se muestra.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { CircleCheck, Clock, Headset, ShieldCheck, TriangleAlert, UserRound } from 'lucide-react';
import type { Rol } from '@ai27-tech/contracts/roles';
import {
  Badge,
  Button,
  EmptyState,
  Inline,
  Modal,
  Skeleton,
  SkeletonText,
  Stack,
  Tab,
  TabList,
  TabPanel,
  Tabs,
} from '@ai27-tech/ui';
import { BloqueError } from '@/components/feedback/BloqueError';
import { useSession } from '@/context/SessionContext';
import { ETIQUETAS_ROL } from '@/lib/etiquetasRol';
import { formatearFechaHora } from '@/lib/fechas';
import { puede } from '@/lib/permisos';
import {
  ErrorAutorizacionInsuficiente,
  ErrorCondicionYaAbierta,
  ErrorEstadiaNoDisponible,
  ErrorEstadiaYaCerrada,
  ErrorIncidenciaNoDisponible,
} from '@/lib/api/historicoViaje';
import type {
  EntradaBitacora,
  Estadia,
  EstadiaEntrada,
  Incidencia,
  IncidenciaEntrada,
} from '@/lib/contracts/historicoViaje';
import { duracionEstadia } from '@/features/viajes/historico/duracionEstadia';
import { formatearDuracion, VARIANTE_EJE } from '@/features/viajes/historico/presentacion';
import { ETIQUETA_EJE, ETIQUETA_MOTIVO } from '@/features/viajes/historico/etiquetas';
import { EstadiaForm } from '@/features/viajes/historico/EstadiaForm';
import { IncidenciaForm } from '@/features/viajes/historico/IncidenciaForm';
import { NotaForm } from '@/features/viajes/historico/NotaForm';
import { RegistroLista, type RegistroItem } from './RegistroLista';
import { ResolucionForm } from '@/features/viajes/historico/incidencias/ResolucionForm';
import {
  useHistoricoViaje,
  type HistoricoQueryState,
} from '@/features/viajes/historico/useHistoricoViaje';
import type {
  PaginaBitacora,
  PaginaEstadias,
  PaginaIncidencias,
} from '@/lib/contracts/historicoViaje';

const panelPestana = {
  flex: 1,
  minHeight: 0,
  display: 'flex',
  flexDirection: 'column',
  paddingTop: 'var(--ui-space-4)',
} as const;

const listaPestana = { flex: 1, minHeight: 0, overflowY: 'auto' } as const;

const textoSecundario = { margin: 0, color: 'var(--ui-color-text-muted)' } as const;

/** Número de la pestaña. */
function numeroPestana(cantidad: number | undefined): string | undefined {
  return cantidad === undefined ? undefined : String(cantidad);
}

/** Fila con el botón principal de la pestaña. */
function AccionPestana({ children }: { readonly children: ReactNode }) {
  return (
    <Inline gap={0} wrap={false} style={{ marginTop: 'var(--ui-space-3)', flex: 'none' }}>
      {children}
    </Inline>
  );
}

/** Tiempo actual que se actualiza cada `intervaloMs`; alimenta la duración de lo abierto. */
function useAhora(intervaloMs: number): number {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setAhora(Date.now()), intervaloMs);
    return () => clearInterval(id);
  }, [intervaloMs]);
  return ahora;
}

/** Esqueleto de una lista: bloques con título, hora y texto, como los registros reales. */
function CargaBloques({ recurso }: { readonly recurso: string }) {
  return (
    <div role="status" aria-label={`Cargando ${recurso}`}>
      <Stack gap={3}>
        {[0, 1].map((bloque) => (
          <Stack key={bloque} gap={2}>
            <Inline gap={2} align="center">
              <Skeleton width="5rem" height="0.875rem" />
              <Skeleton width="6rem" height="0.75rem" />
            </Inline>
            <SkeletonText lines={2} />
          </Stack>
        ))}
      </Stack>
    </div>
  );
}

/** Estado común de una lista. */
function estadoDeLista<T>({
  estado,
  recurso,
  errorMensaje,
  vacioMensaje,
}: {
  readonly estado: HistoricoQueryState<{ items: T[] }>;
  readonly recurso: string;
  readonly errorMensaje: string;
  readonly vacioMensaje: string;
}): ReactNode {
  if (estado.cargando) return <CargaBloques recurso={recurso} />;
  if (estado.error) return <BloqueError mensaje={errorMensaje} onReintentar={estado.reintentar} />;
  if ((estado.datos?.items.length ?? 0) === 0) {
    return <EmptyState size="sm" title={vacioMensaje} />;
  }
  return null;
}

function rolDeAutor(autor: string): Rol | null {
  const texto = autor.toLowerCase();
  const rol = (Object.keys(ETIQUETAS_ROL) as Rol[]).find((r) =>
    texto.includes(ETIQUETAS_ROL[r].toLowerCase()),
  );
  return rol ?? null;
}

function iconoDeAutor(rol: Rol | null): ReactNode {
  if (rol === 'monitorista') return <Headset size={12} aria-hidden="true" />;
  if (rol === 'administrador') return <ShieldCheck size={12} aria-hidden="true" />;
  return <UserRound size={12} aria-hidden="true" />;
}

/** Más reciente primero. */
function masRecientePrimero<T>(items: readonly T[], marca: (item: T) => string): T[] {
  return [...items].sort((a, b) => Date.parse(marca(b)) - Date.parse(marca(a)));
}

function Etiquetas({ children }: { readonly children: ReactNode }) {
  return (
    <Inline gap={2} wrap>
      {children}
    </Inline>
  );
}

function Bitacora({ estado }: { readonly estado: HistoricoQueryState<PaginaBitacora> }) {
  const vacia = estadoDeLista({
    estado,
    recurso: 'bitácora',
    errorMensaje: 'No se pudo cargar la bitácora.',
    vacioMensaje: 'Aún no hay notas en la bitácora.',
  });
  if (vacia) return vacia;
  const items = masRecientePrimero(estado.datos?.items ?? [], (e: EntradaBitacora) => e.ts).map(
    (entrada): RegistroItem => ({
      id: entrada.id,
      icono: iconoDeAutor(rolDeAutor(entrada.autor)),
      titulo: entrada.texto,
      detalle: `${formatearFechaHora(entrada.ts)} · ${entrada.autor}`,
    }),
  );
  return <RegistroLista items={items} etiqueta="Notas de la bitácora" />;
}

function Incidencias({
  estado,
  onResolver,
}: {
  readonly estado: HistoricoQueryState<PaginaIncidencias>;
  readonly onResolver: ((incidencia: Incidencia) => void) | undefined;
}) {
  const vacia = estadoDeLista({
    estado,
    recurso: 'incidencias',
    errorMensaje: 'No se pudieron cargar las incidencias.',
    vacioMensaje: 'No hay incidencias registradas en este viaje.',
  });
  if (vacia) return vacia;
  const items = masRecientePrimero(estado.datos?.items ?? [], (i: Incidencia) => i.abierta_en).map(
    (incidencia): RegistroItem => {
      const resuelta = incidencia.estado === 'resuelta';
      return {
        id: incidencia.id,
        icono: resuelta ? (
          <CircleCheck size={12} aria-hidden="true" />
        ) : (
          <TriangleAlert size={12} aria-hidden="true" />
        ),
        alerta: !resuelta,
        titulo: incidencia.tipo_interno,
        detalle: `${resuelta ? 'Resuelta' : 'En atención'} · Abierta ${formatearFechaHora(
          incidencia.abierta_en,
        )}${incidencia.resuelta_en ? ` · Resuelta ${formatearFechaHora(incidencia.resuelta_en)}` : ''}`,
        extra:
          !resuelta && onResolver ? (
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
          ) : undefined,
      };
    },
  );
  return <RegistroLista items={items} etiqueta="Incidencias del viaje" />;
}

/** Cada estadía es un registro. La duración no se califica (DEC-038). */
function Estadias({
  estado,
  onCerrar,
}: {
  readonly estado: HistoricoQueryState<PaginaEstadias>;
  readonly onCerrar: ((estadia: Estadia) => void) | undefined;
}) {
  const ahora = useAhora(60_000);
  const vacia = estadoDeLista({
    estado,
    recurso: 'estadías',
    errorMensaje: 'No se pudieron cargar las estadías.',
    vacioMensaje: 'Aún no hay estadías registradas.',
  });
  if (vacia) return vacia;
  const items = masRecientePrimero(estado.datos?.items ?? [], (e: Estadia) => e.inicio).map(
    (estadia): RegistroItem => {
      const abierta = estadia.cierre === null || estadia.cierre === undefined;
      const duracion = abierta
        ? `En curso: ${formatearDuracion(Math.max(0, ahora - Date.parse(estadia.inicio)))}`
        : `Duración: ${formatearDuracion(duracionEstadia(estadia))}`;
      return {
        id: estadia.id,
        icono: <Clock size={12} aria-hidden="true" />,
        titulo: ETIQUETA_MOTIVO[estadia.motivo],
        detalle: `Inicio ${formatearFechaHora(estadia.inicio)}${
          abierta ? '' : ` · Cierre ${formatearFechaHora(estadia.cierre ?? '')}`
        } · ${duracion}`,
        extra: (
          <Stack gap={2}>
            <Etiquetas>
              <Badge variant={VARIANTE_EJE[estadia.eje_autorizacion]}>
                {ETIQUETA_EJE[estadia.eje_autorizacion]}
              </Badge>
            </Etiquetas>
            {abierta && onCerrar && (
              <Inline gap={0} wrap={false}>
                <Button
                  variant="secondary"
                  size="sm"
                  type="button"
                  onClick={() => onCerrar(estadia)}
                >
                  Cerrar
                </Button>
              </Inline>
            )}
          </Stack>
        ),
      };
    },
  );
  return <RegistroLista items={items} etiqueta="Estadías del viaje" />;
}

interface AvisosPanel {
  readonly avisar: (mensaje: string, tipo?: 'success' | 'error') => void;
  readonly avisarFalloDeAccion: (err: unknown) => boolean;
}

function ContenidoHistorico({
  viajeId,
  avisar,
  avisarFalloDeAccion,
}: { readonly viajeId: string } & AvisosPanel) {
  const { usuario } = useSession();
  const h = useHistoricoViaje(viajeId);
  const [pestana, setPestana] = useState('bitacora');
  const [notaAbierta, setNotaAbierta] = useState(false);
  const [estadiaAbierta, setEstadiaAbierta] = useState(false);
  const [incidenciaAbierta, setIncidenciaAbierta] = useState(false);
  const [incidenciaAResolver, setIncidenciaAResolver] = useState<Incidencia | null>(null);
  const [estadiaACerrar, setEstadiaACerrar] = useState<Estadia | null>(null);

  if (h.esProhibido) {
    return (
      <p className="ui-text-body-sm" style={textoSecundario}>
        No tienes permiso para ver el histórico de este viaje.
      </p>
    );
  }
  if (h.esNoEncontrado) {
    return (
      <p className="ui-text-body-sm" style={textoSecundario}>
        Viaje no encontrado.
      </p>
    );
  }

  const rol = usuario?.rol;
  const puedeCorregir = puede(rol, 'viaje.incidencia.resolver');
  const puedeRegistrarNota = puede(rol, 'viaje.bitacora.registrar');
  const puedeOperarEstadia = puede(rol, 'viaje.estadia.operar');
  const hayIncidenciaEnAtencion =
    h.incidencias.datos?.items.some((incidencia) => incidencia.estado === 'en_atencion') ?? false;
  const puedeAbrirIncidencia = puede(rol, 'viaje.incidencia.abrir') && !hayIncidenciaEnAtencion;

  const avisarFallo = (error: unknown, mensaje: string) => {
    if (error instanceof ErrorAutorizacionInsuficiente) {
      avisar('No tienes permiso para esta acción en este viaje.');
      return;
    }
    if (!avisarFalloDeAccion(error)) avisar(mensaje);
  };

  const registrarNota = async (texto: string) => {
    try {
      await h.registrarNota({ texto });
      setNotaAbierta(false);
      avisar('Nota registrada en la bitácora.', 'success');
    } catch (error) {
      avisarFallo(error, 'No se pudo registrar la nota.');
    }
  };
  const abrirEstadia = async (entrada: EstadiaEntrada) => {
    try {
      await h.abrirEstadia(entrada);
      setEstadiaAbierta(false);
      avisar('Estadía abierta.', 'success');
    } catch (error) {
      avisarFallo(error, 'No se pudo abrir la estadía.');
    }
  };
  const confirmarCierreEstadia = async () => {
    if (!estadiaACerrar) return;
    try {
      await h.cerrarEstadia(estadiaACerrar.id);
      avisar('Estadía cerrada.', 'success');
    } catch (error) {
      if (error instanceof ErrorEstadiaYaCerrada) {
        avisar('La estadía ya estaba cerrada.');
      } else if (error instanceof ErrorEstadiaNoDisponible) {
        avisar('La estadía ya estaba cerrada o no existe.');
      } else {
        avisarFallo(error, 'No se pudo cerrar la estadía.');
      }
    }
    setEstadiaACerrar(null);
  };
  const abrirIncidencia = async (entrada: IncidenciaEntrada) => {
    try {
      await h.abrirIncidencia(entrada);
      setIncidenciaAbierta(false);
      avisar('Incidencia marcada.', 'success');
    } catch (error) {
      if (error instanceof ErrorCondicionYaAbierta) {
        // Reenviar no cambia el resultado.
        setIncidenciaAbierta(false);
        avisar('Ya existe una incidencia abierta para este viaje.');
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
        avisar('No tienes autorización para resolver incidencias.');
      } else if (error instanceof ErrorIncidenciaNoDisponible) {
        avisar('La incidencia ya fue resuelta o no existe.');
      } else {
        avisar('No se pudo resolver la incidencia.');
      }
      setIncidenciaAResolver(null);
    }
  };

  return (
    <>
      <Tabs
        value={pestana}
        onChange={setPestana}
        style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
      >
        <TabList aria-label="Histórico del viaje">
          <Tab
            value="bitacora"
            data-pestana="primary"
            badge={numeroPestana(h.bitacora.datos?.items.length)}
          >
            Bitácora
          </Tab>
          <Tab
            value="incidencias"
            data-pestana="danger"
            badge={numeroPestana(h.incidencias.datos?.items.length)}
          >
            Incidencias
          </Tab>
          <Tab
            value="estadias"
            data-pestana="warning"
            badge={numeroPestana(h.estadias.datos?.items.length)}
          >
            Estadías
          </Tab>
        </TabList>
        <TabPanel value="bitacora" style={panelPestana}>
          <div style={listaPestana}>
            <Bitacora estado={h.bitacora} />
          </div>
          {puedeRegistrarNota && (
            <AccionPestana>
              <Button
                fullWidth
                variant="primary"
                type="button"
                onClick={() => setNotaAbierta(true)}
              >
                Nueva nota
              </Button>
            </AccionPestana>
          )}
        </TabPanel>
        <TabPanel value="incidencias" style={panelPestana}>
          <div style={listaPestana}>
            <Incidencias
              estado={h.incidencias}
              onResolver={puedeCorregir ? setIncidenciaAResolver : undefined}
            />
          </div>
          {puedeAbrirIncidencia && (
            <AccionPestana>
              <Button
                fullWidth
                variant="secondary"
                type="button"
                onClick={() => setIncidenciaAbierta(true)}
              >
                Marcar incidencia
              </Button>
            </AccionPestana>
          )}
        </TabPanel>
        <TabPanel value="estadias" style={panelPestana}>
          <div style={listaPestana}>
            <Estadias
              estado={h.estadias}
              onCerrar={puedeOperarEstadia ? setEstadiaACerrar : undefined}
            />
          </div>
          {puedeOperarEstadia && (
            <AccionPestana>
              <Button
                fullWidth
                variant="secondary"
                type="button"
                onClick={() => setEstadiaAbierta(true)}
              >
                Abrir estadía
              </Button>
            </AccionPestana>
          )}
        </TabPanel>
      </Tabs>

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
    </>
  );
}

export function PanelHistoricoViaje({
  viajeId,
  avisar,
  avisarFalloDeAccion,
}: { readonly viajeId: string } & AvisosPanel) {
  const { usuario } = useSession();
  if (!puede(usuario?.rol, 'viaje.historico.ver')) {
    return (
      <p className="ui-text-body-sm" style={textoSecundario}>
        No tienes permiso para ver el histórico de este viaje.
      </p>
    );
  }
  return (
    <ContenidoHistorico
      viajeId={viajeId}
      avisar={avisar}
      avisarFalloDeAccion={avisarFalloDeAccion}
    />
  );
}
