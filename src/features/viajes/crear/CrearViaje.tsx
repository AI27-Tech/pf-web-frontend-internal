/*
 * Pantalla de creación de viaje por Operación (E8-T11).
 *
 * La selección de cliente queda bloqueada mientras el BFF no publique una
 * operación contractual para el catálogo. No se ofrece texto libre ni un
 * endpoint alterno: la brecha se muestra como estado accionable.
 *
 * El formulario replica el de solicitud del portal del cliente (Ruta, Servicio, Fecha y
 * hora, vista previa lateral). Lo propio de Operación se suma aparte: el selector de
 * cliente y la escolta, elegida del roster en un modal.
 *
 * Al crear el viaje (con o sin escolta) se navega a su detalle con el aviso «Viaje creado.».
 * Si el viaje se creó pero algo no se pudo confirmar, la pantalla se queda con el resultado y
 * no deja reenviar.
 *
 * Ruta: origen → destinos intermedios (opcionales, numerados y reordenables) → destino
 * final. Al enviar, `destinos` lleva `[...intermedios, destinoFinal]`.
 *
 * BRECHA CONTRACTUAL — escolta: el tipo de escolta (Patrulla o Moto) y la sobreescolta se
 * capturan y se muestran en la vista previa, pero NO se envían: `CrearViajeEntrada` aún no
 * tiene esos campos (ni en `bff.gen.ts` tracer.40 ni en la rama de contrato revisada). Hoy
 * la escolta viaja por las unidades del roster (`asignarRecursos`). Cuando el contrato los
 * publique, se agregan en `construirCrearViajeEntrada`. El tipo de escolta es obligatorio
 * igual que en el portal del cliente.
 */

import { useEffect, useRef, useState } from 'react';

import {
  Alert,
  Breadcrumb,
  Button,
  Card,
  CardBody,
  Divider,
  Form,
  FormSection,
  Inline,
  PageHeader,
  Stack,
} from '@ai27-tech/ui';
import { useNavigate } from '@tanstack/react-router';

import { EnlaceRuta } from '@/components/layout/EnlaceRuta';
import { useSession } from '@/context/SessionContext';
import { ApiError } from '@/lib/api/errors';
import { ContenedorAvisos, DURACION_AVISO_MS, type Aviso } from '@/lib/avisos';
import { dejarAvisoPendiente } from '@/lib/avisos/avisoPendiente';
import { puede } from '@/lib/permisos';
import { useCapturaPendiente } from '@/lib/capturaPendiente';
import { AccesoNoAutorizado } from './AccesoNoAutorizado';
import { ClienteSelector } from './ClienteSelector';
import {
  mensajeErrorCrearViaje,
  quitarError,
  validarDatosCrearViaje,
  type DatosCrearViaje,
  type ErroresCrearViaje,
  type ResultadoCrearViaje,
} from './adaptadorCrearViaje';
import { ResultadoCreacion } from './ResultadoCreacion';
import { SeccionEscolta } from './SeccionEscolta';
import { SolicitudVistaPrevia } from './SolicitudVistaPrevia';
import { useCrearViaje } from './useCrearViaje';
import { SeccionProgramacion } from './SeccionProgramacion';
import { SeccionRuta } from './SeccionRuta';
import { SeccionServicioEscolta } from './SeccionServicioEscolta';
import { useProgramacion } from './useProgramacion';
import { useRutaViaje } from './useRutaViaje';
import { useServicioEscolta } from './useServicioEscolta';
import { nombresDeClientes } from '../detalle/columnaClienteUnidad';

/** El botón de envío vive fuera del <form> (bajo la vista previa) y se asocia por este id. */
const ID_FORMULARIO = 'form-crear-viaje';

/** Aviso efímero del `403` al crear (Requirement T2.3). */
const AVISO_SIN_PERMISO: Aviso = {
  id: 'aviso-sin-permiso',
  mensaje: 'No tienes permiso para crear viajes.',
  variante: 'error',
  duracionMs: DURACION_AVISO_MS,
};

export function CrearViaje() {
  const { usuario, sesion } = useSession();
  const navigate = useNavigate();
  const [clienteId, setClienteId] = useState('');
  const ruta = useRutaViaje();
  // Escolta: hoy solo se captura y se muestra; el contrato aún no la acepta (ver cabecera).
  const servicio = useServicioEscolta();
  const programacion = useProgramacion();
  const [unidadesIds, setUnidadesIds] = useState<Set<string>>(new Set());
  const [errores, setErrores] = useState<ErroresCrearViaje>({});
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoCrearViaje | null>(null);
  const envioEnCurso = useRef(false);
  // Sin permiso para crear no se piden clientes ni unidades (Requirement 2.5, T2.7).
  const autorizado = puede(usuario?.rol, 'viaje.crear');
  const c = useCrearViaje(autorizado);
  // Aviso efímero de `403` (Requirement T2.3): la pantalla y lo capturado quedan intactos.
  // Es un solo aviso que se enciende o se apaga: un segundo 403 con el aviso visible no lo
  // duplica, y uno que llega después de cerrarse lo vuelve a mostrar.
  const [avisoSinPermiso, setAvisoSinPermiso] = useState(false);
  const avisos: readonly Aviso[] = avisoSinPermiso ? [AVISO_SIN_PERMISO] : [];

  // Con datos sin enviar se pide confirmar al salir y el login avisa si la sesión se corta.
  useCapturaPendiente(
    resultado === null &&
      (clienteId !== '' ||
        ruta.origen !== '' ||
        ruta.destino !== '' ||
        ruta.numeroEnvioDestino !== '' ||
        ruta.conParadas ||
        servicio.tipoServicio !== '' ||
        servicio.tipoEscolta !== '' ||
        servicio.conSobreescolta ||
        programacion.fecha !== '' ||
        programacion.hora !== '' ||
        unidadesIds.size > 0),
  );

  // Navegar en un efecto posterior a `useCapturaPendiente`, y no junto a `setResultado`, deja
  // que su limpieza libere la captura antes de salir: si no, `GuardaCaptura` pediría confirmar.
  useEffect(() => {
    if (resultado?.tipo !== 'aprobado' && resultado?.tipo !== 'asignado') return;
    dejarAvisoPendiente('Viaje creado.', 'success');
    void navigate({ to: '/viajes/$id', params: { id: resultado.viaje.id } });
  }, [resultado, navigate]);

  if (!autorizado) {
    return <AccesoNoAutorizado onVolver={() => void navigate({ to: '/viajes' })} />;
  }

  const datos: DatosCrearViaje = {
    clienteId,
    origen: ruta.origen,
    destinos: [...ruta.destinos],
    // Instante UTC (RFC 3339) ya combinado; '' si falta o es irreal.
    fechaHora: programacion.iso,
    unidadesIds: [...unidadesIds],
    ...(servicio.tipoServicio !== '' ? { tipoServicio: servicio.tipoServicio } : {}),
  };

  // Mismo criterio que el portal del cliente: el envío queda deshabilitado hasta que la
  // ruta, el tipo de escolta y la fecha y hora estén completos. El cliente es propio de
  // Operación. Junto al botón se dice el primer motivo que aplique.
  const motivoBloqueo: string | null =
    clienteId.trim() === ''
      ? 'Elige un cliente.'
      : ruta.origen.trim() === ''
        ? 'Indica el origen.'
        : !ruta.completa
          ? 'Completa el destino final y los destinos intermedios.'
          : servicio.tipoEscolta === ''
            ? 'Elige el tipo de escolta.'
            : !servicio.completo
              ? 'Elige el tipo de sobreescolta.'
              : !programacion.valida
                ? 'Indica una fecha y hora válidas.'
                : null;
  const puedeEnviar = motivoBloqueo === null;
  // Con el viaje ya creado, reenviar crearía otro.
  // shortcut: solo cubre los resultados con `viaje`. Un POST que falla por red o por tiempo de
  // espera no trae `viaje` y deja reenviar; si el servicio sí lo creó, el reintento lo duplica.
  // Mejorar cuando `crearViaje` acepte una clave de idempotencia en el contrato.
  const viajeCreado = resultado?.viaje !== undefined;
  const deshabilitado = c.enviando || viajeCreado;

  const confirmar = async () => {
    if (envioEnCurso.current || !puedeEnviar || viajeCreado) return;

    const nuevosErrores = validarDatosCrearViaje(datos);
    setErrores(nuevosErrores);
    setErrorEnvio(null);
    setResultado(null);
    if (Object.keys(nuevosErrores).length > 0) return;

    envioEnCurso.current = true;
    try {
      const nuevoResultado = await c.crear(datos);
      setResultado(nuevoResultado);
    } catch (error) {
      if (error instanceof ApiError && error.kind === 'sesionFinalizada') return;
      if (error instanceof ApiError && error.kind === 'prohibido') {
        setAvisoSinPermiso(true);
        return;
      }
      setErrorEnvio(mensajeErrorCrearViaje(error));
    } finally {
      envioEnCurso.current = false;
    }
  };

  const volver = () => void navigate({ to: '/viajes' });

  return (
    <Stack gap={4} style={{ maxWidth: '80rem' }}>
      <ContenedorAvisos avisos={avisos} onCerrar={() => setAvisoSinPermiso(false)} />
      <PageHeader
        breadcrumb={
          <Breadcrumb
            items={[{ label: 'Viajes', href: '/viajes', as: EnlaceRuta }, { label: 'Crear viaje' }]}
          />
        }
        title="Crear viaje"
        description="Registra los datos esenciales y, si aplica, selecciona una escolta completa."
      />

      <div className="grid w-full items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card variant="outlined" padding="lg" className="w-full">
          <CardBody>
            <Form
              id={ID_FORMULARIO}
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                void confirmar();
              }}
            >
              <FormSection
                title="Datos del cliente"
                description="Elige para quién se crea el viaje."
              >
                <ClienteSelector
                  estado={
                    c.cargandoClientes
                      ? 'cargando'
                      : c.errorClientes instanceof ApiError && c.errorClientes.kind === 'prohibido'
                        ? 'prohibido'
                        : c.errorClientes
                          ? 'error'
                          : c.clientes.length === 0
                            ? 'vacio'
                            : 'disponible'
                  }
                  clientes={c.clientes}
                  value={clienteId}
                  error={errores.cliente}
                  onChange={(value) => {
                    setClienteId(value);
                    setErrores((actuales) => quitarError(actuales, 'cliente'));
                  }}
                  onReintentar={c.reintentarClientes}
                  disabled={deshabilitado}
                />
              </FormSection>

              <Divider />

              <SeccionRuta
                ruta={ruta}
                errores={errores}
                onLimpiarError={(campo) => setErrores((actuales) => quitarError(actuales, campo))}
                deshabilitado={deshabilitado}
              />

              <Divider />

              <SeccionServicioEscolta servicio={servicio} deshabilitado={deshabilitado} />

              <Divider />

              <SeccionProgramacion programacion={programacion} deshabilitado={deshabilitado} />

              <Divider />

              <SeccionEscolta
                unidades={c.unidades}
                clienteId={clienteId}
                nombresCliente={nombresDeClientes(c.clientes)}
                cargando={c.cargandoUnidades}
                error={c.errorUnidades}
                seleccionadas={unidadesIds}
                deshabilitado={deshabilitado}
                onSelectionChange={setUnidadesIds}
                onReintentar={c.reintentarUnidades}
              />
            </Form>
          </CardBody>
        </Card>

        {/*
          Columna derecha: la vista previa y, debajo, el resultado, los errores y los botones.
          El botón de envío está fuera del <form> y lo envía por el atributo `form`.
        */}
        <Stack gap={4} className="lg:sticky lg:top-6">
          <SolicitudVistaPrevia
            origen={ruta.origen}
            paradas={ruta.paradas.map((p) => p.nombre)}
            destino={ruta.destino}
            tipoServicio={servicio.etiquetas.tipoServicio}
            tipoEscolta={servicio.etiquetas.tipoEscolta}
            sobreescolta={servicio.etiquetas.sobreescolta}
            fechaHora={programacion.iso}
          />
          {errorEnvio && <Alert variant="danger">{errorEnvio}</Alert>}
          {(resultado?.tipo === 'asignacion_fallida' ||
            resultado?.tipo === 'respuesta_insuficiente') && (
            <ResultadoCreacion
              resultado={resultado}
              onIrAlViaje={(id) => void navigate({ to: '/viajes/$id', params: { id } })}
            />
          )}
          <Stack gap={2}>
            {motivoBloqueo !== null && !c.enviando && (
              <p
                className="ui-text-body-xs"
                style={{ margin: 0, color: 'var(--ui-color-text-muted)' }}
              >
                {motivoBloqueo}
              </p>
            )}
            <Inline gap={2} justify="end">
              <Button variant="secondary" type="button" onClick={volver} disabled={c.enviando}>
                Cancelar
              </Button>
              <Button
                variant="primary"
                type="submit"
                form={ID_FORMULARIO}
                loading={c.enviando}
                disabled={deshabilitado || !sesion || !puedeEnviar}
              >
                Confirmar creación
              </Button>
            </Inline>
          </Stack>
        </Stack>
      </div>
    </Stack>
  );
}

export default CrearViaje;
