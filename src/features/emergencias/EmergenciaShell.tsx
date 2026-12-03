/*
 * Cascarón de las vistas de la emergencia (E8-T18), análogo a `ViajeShell`.
 *
 * Dibuja el encabezado con el estado, las acciones del caso y las pestañas (dentro del
 * `PageHeader`). El contenido de cada sección va en `children` y lee el caso desde
 * `CasoEmergenciaContexto`. Lo monta la ruta padre `/emergencias/$id`.
 */
import { useCallback, useState, type ReactNode } from 'react';
import {
  Alert,
  Breadcrumb,
  Button,
  Inline,
  Modal,
  PageHeader,
  Skeleton,
  Stack,
  Toast,
} from '@ai27-tech/ui';
import { EnlaceRuta } from '@/components/layout/EnlaceRuta';
import { BloqueError } from '@/components/feedback/BloqueError';
import { useSession } from '@/context/SessionContext';
import { ErrorEmergenciaNoDisponible, ErrorSinAccesoEmergencias } from '@/lib/api/emergencias';
import { puedeCerrar, puedeDevolver, puedeReclamar, puedeResolver } from './afordancias';
import { BannerActualizacion } from './BannerActualizacion';
import { CasoEmergenciaContexto } from './CasoEmergenciaContexto';
import { DialogoResolucion } from './DialogoResolucion';
import { EsqueletoEmergencia } from './EsqueletoEmergencia';
import { EstadoEmergenciaBadge } from './EstadoEmergenciaBadge';
import { ETIQUETA_ORIGEN_EMERGENCIA, etiquetaResponsable } from './etiquetas';
import { NavegacionEmergencia, type SeccionEmergencia } from './NavegacionEmergencia';
import { useAccionesCaso } from './useAccionesCaso';
import { useCasoEmergencia } from './useCasoEmergencia';
import { useNavigate } from '@tanstack/react-router';

const ETIQUETA_SECCION: Record<Exclude<SeccionEmergencia, 'detalle'>, string> = {
  bitacora: 'Bitácora',
};

export interface EmergenciaShellProps {
  readonly id: string;
  readonly seccion: SeccionEmergencia;
  readonly children: ReactNode;
}

export function EmergenciaShell({ id, seccion, children }: EmergenciaShellProps) {
  const { usuario } = useSession();
  const navegar = useNavigate();
  const caso = useCasoEmergencia(id);
  const [aviso, setAviso] = useState<string | null>(null);
  const [confirmarDevolucion, setConfirmarDevolucion] = useState(false);
  const [confirmarCierre, setConfirmarCierre] = useState(false);
  const [resolviendo, setResolviendo] = useState(false);
  const [errorResolucion, setErrorResolucion] = useState<string | null>(null);

  const refrescar = useCallback(() => {
    void caso.recargar();
  }, [caso]);
  const acciones = useAccionesCaso(caso.detalle?.caso ?? null, refrescar);

  const rol = usuario?.rol ?? null;
  const sujetoId = usuario?.id ?? '';
  const bloqueado = acciones.enCurso !== null;
  const detalle = caso.detalle;
  const cargandoInicial = caso.cargando && !detalle;

  const onReclamar = async () => {
    if (await acciones.reclamar()) setAviso('Caso reclamado. Ya eres su responsable.');
  };
  const onDevolver = async () => {
    if (await acciones.devolver()) setAviso('Caso devuelto al pool.');
  };
  const onResolver = async (nota: string) => {
    const ok = await acciones.resolver(nota);
    if (ok) setAviso('Emergencia resuelta.');
    return ok;
  };
  const onCerrar = async () => {
    if (await acciones.cerrar()) void navegar({ to: '/emergencias' });
  };

  const sinAcceso =
    caso.error instanceof ErrorSinAccesoEmergencias ||
    caso.error instanceof ErrorEmergenciaNoDisponible;

  const migas =
    seccion === 'detalle'
      ? [{ label: 'Emergencias', href: '/emergencias', as: EnlaceRuta }, { label: 'Detalle' }]
      : [
          { label: 'Emergencias', href: '/emergencias', as: EnlaceRuta },
          { label: 'Detalle', href: `/emergencias/${id}`, as: EnlaceRuta },
          { label: ETIQUETA_SECCION[seccion] },
        ];

  const descripcionCaso = detalle
    ? `Origen: ${ETIQUETA_ORIGEN_EMERGENCIA[detalle.caso.origen]} · Responsable: ${etiquetaResponsable(detalle.caso, sujetoId)}`
    : undefined;

  const botones = detalle && (
    <Inline gap={2} wrap align="center">
      {puedeReclamar(rol, detalle.caso) && (
        <Button onClick={() => void onReclamar()} disabled={bloqueado}>
          Reclamar
        </Button>
      )}
      {puedeDevolver(rol, detalle.caso, sujetoId) && (
        <Button variant="outline" onClick={() => setConfirmarDevolucion(true)} disabled={bloqueado}>
          Devolver al pool
        </Button>
      )}
      {puedeResolver(rol, detalle.caso, sujetoId) && (
        <Button
          variant="success"
          onClick={() => {
            setErrorResolucion(null);
            setResolviendo(true);
          }}
          disabled={bloqueado}
        >
          Resolver
        </Button>
      )}
      {puedeCerrar(rol, detalle.caso) && (
        <Button variant="secondary" onClick={() => setConfirmarCierre(true)} disabled={bloqueado}>
          Cerrar emergencia
        </Button>
      )}
    </Inline>
  );

  return (
    <Stack gap={4}>
      <PageHeader
        title={
          <Inline gap={2} align="center" wrap>
            <span>
              {seccion === 'detalle' ? 'Detalle de la Emergencia' : 'Bitácora de la Emergencia'}
            </span>
            {detalle && <EstadoEmergenciaBadge estado={detalle.caso.estado} />}
            {cargandoInicial && <Skeleton variant="rect" width={90} height={22} />}
          </Inline>
        }
        description={detalle ? descripcionCaso : undefined}
        breadcrumb={<Breadcrumb items={migas} />}
        actions={botones || undefined}
      >
        {(detalle || cargandoInicial) && <NavegacionEmergencia id={id} actual={seccion} />}
      </PageHeader>
      {aviso && (
        <Toast variant="success" title={aviso} onClose={() => setAviso(null)}>
          Los cambios ya están aplicados.
        </Toast>
      )}
      {/* Región accesible: anuncia cambios de estado o responsable del caso (Req 10.8). */}
      <div role="status" aria-live="polite">
        {caso.anuncio && <Alert variant="info">{caso.anuncio}</Alert>}
      </div>
      {acciones.error && <Alert variant="danger">{acciones.error.message}</Alert>}
      {cargandoInicial && <EsqueletoEmergencia seccion={seccion} />}
      {sinAcceso && <Alert variant="danger">La emergencia no está disponible para ti.</Alert>}
      {caso.error && !sinAcceso && !detalle && (
        <BloqueError mensaje={caso.error.message} onReintentar={() => void caso.recargar()} />
      )}
      {detalle && (
        <>
          <BannerActualizacion
            desactualizada={caso.desactualizada}
            actualizadoEn={caso.actualizadoEn}
          />
          <CasoEmergenciaContexto.Provider
            value={{
              detalle,
              notas: caso.notas,
              hayMasNotas: caso.hayMasNotas,
              cargandoMasNotas: caso.cargandoMasNotas,
              onCargarMasNotas: () => void caso.cargarMasNotas(),
            }}
          >
            {children}
          </CasoEmergenciaContexto.Provider>
        </>
      )}
      {resolviendo && (
        <DialogoResolucion
          enviando={acciones.enCurso === 'resolver'}
          error={errorResolucion}
          onCancelar={() => setResolviendo(false)}
          onConfirmar={async (nota) => {
            const ok = await onResolver(nota);
            if (ok) {
              setResolviendo(false);
            } else {
              setErrorResolucion('No se pudo resolver. Revisa la nota y el estado del caso.');
            }
            return ok;
          }}
        />
      )}
      <Modal
        open={confirmarDevolucion}
        onClose={() => setConfirmarDevolucion(false)}
        title="Devolver emergencia al pool"
      >
        <Stack gap={4}>
          <p>
            La emergencia quedará sin responsable y cualquier persona de Reacción podrá reclamarla.
          </p>
          <Inline gap={2} justify="end" wrap={false} align="stretch">
            <Button variant="outline" onClick={() => setConfirmarDevolucion(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                setConfirmarDevolucion(false);
                void onDevolver();
              }}
              disabled={bloqueado}
            >
              Devolver al pool
            </Button>
          </Inline>
        </Stack>
      </Modal>
      <Modal
        open={confirmarCierre}
        onClose={() => setConfirmarCierre(false)}
        title="Cerrar emergencia"
      >
        <Stack gap={4}>
          <p>Al cerrar, la emergencia sale de la bandeja y ya no admite notas.</p>
          <Inline gap={2} justify="end" wrap={false} align="stretch">
            <Button variant="outline" onClick={() => setConfirmarCierre(false)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmarCierre(false);
                void onCerrar();
              }}
              disabled={bloqueado}
            >
              Cerrar emergencia
            </Button>
          </Inline>
        </Stack>
      </Modal>
    </Stack>
  );
}
