/*
 * Pantalla de creación de viaje por Operación (E8-T11).
 *
 * La selección de cliente queda bloqueada mientras el BFF no publique una
 * operación contractual para el catálogo. No se ofrece texto libre ni un
 * endpoint alterno: la brecha se muestra como estado accionable.
 *
 * El formulario replica el de solicitud del portal del cliente (Ruta, Servicio, Fecha y
 * hora, vista previa lateral). Lo propio de Operación se suma aparte: el selector de
 * cliente y las unidades del roster.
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
  DateInput,
  Divider,
  Form,
  FormField,
  FormRow,
  FormSection,
  Inline,
  PageHeader,
  Stack,
  TimePicker,
} from '@ai27-tech/ui';
import { useNavigate } from '@tanstack/react-router';

import { EnlaceRuta } from '@/components/layout/EnlaceRuta';
import { useSession } from '@/context/SessionContext';
import { ApiError } from '@/lib/api/errors';
import { ContenedorAvisos, useAvisos } from '@/lib/avisos';
import { puede } from '@/lib/permisos';
import { onCut } from '@/lib/api/sessionCut';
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
import { resolverFechaHora } from './fechaHora';
import { ResultadoCreacion } from './ResultadoCreacion';
import { RosterUnidades } from './RosterUnidades';
import { SolicitudVistaPrevia } from './SolicitudVistaPrevia';
import { useCrearViaje } from './useCrearViaje';
import { SeccionRuta } from './SeccionRuta';
import { SeccionServicioEscolta } from './SeccionServicioEscolta';
import { useRutaViaje } from './useRutaViaje';
import { useServicioEscolta } from './useServicioEscolta';
import { nombresDeClientes } from '../detalle/columnaClienteUnidad';

/** El botón de envío vive fuera del <form> (bajo la vista previa) y se asocia por este id. */
const ID_FORMULARIO = 'form-crear-viaje';

/** Aviso efímero del `403` al crear (Requirement T2.3). */
const MENSAJE_SIN_PERMISO = 'No tienes permiso para crear viajes.';

export function CrearViaje() {
  const { usuario, sesion } = useSession();
  const navigate = useNavigate();
  const [clienteId, setClienteId] = useState('');
  const ruta = useRutaViaje();
  // Escolta: hoy solo se captura y se muestra; el contrato aún no la acepta (ver cabecera).
  const servicio = useServicioEscolta();
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('');
  const [unidadesIds, setUnidadesIds] = useState<Set<string>>(new Set());
  const [errores, setErrores] = useState<ErroresCrearViaje>({});
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoCrearViaje | null>(null);
  const [avisoSesionFinalizada, setAvisoSesionFinalizada] = useState(false);
  const envioEnCurso = useRef(false);
  // Sin permiso para crear no se piden clientes ni unidades (Requirement 2.5, T2.7).
  const autorizado = puede(usuario?.rol, 'viaje.crear');
  const c = useCrearViaje(autorizado);
  // Aviso efímero de `403` (Requirement T2.3): la pantalla y lo capturado quedan intactos.
  const { avisos, avisar, cerrar: cerrarAviso } = useAvisos();

  useEffect(() => onCut(() => setAvisoSesionFinalizada(true)), []);

  if (!autorizado) {
    return <AccesoNoAutorizado onVolver={() => void navigate({ to: '/viajes' })} />;
  }

  // Fecha y hora son obligatorias y van juntas: el contrato solo acepta un instante
  // completo (`fecha_hora_servicio`). Si falta una, o la fecha es irreal, no se envía.
  const fechaHora = resolverFechaHora(fecha, hora);
  const errorFecha =
    fechaHora.estado === 'invalido'
      ? 'Escribe una fecha válida.'
      : fechaHora.estado === 'incompleto' && fechaHora.falta === 'fecha'
        ? 'Indica también la fecha.'
        : undefined;
  const errorHora =
    fechaHora.estado === 'incompleto' && fechaHora.falta === 'hora'
      ? 'Indica también la hora.'
      : undefined;

  const datos: DatosCrearViaje = {
    clienteId,
    origen: ruta.origen,
    destinos: [...ruta.destinos],
    // Instante UTC (RFC 3339) ya combinado; '' si falta o es irreal.
    fechaHora: fechaHora.estado === 'valido' ? fechaHora.iso : '',
    unidadesIds: [...unidadesIds],
    ...(servicio.tipoServicio !== '' ? { tipoServicio: servicio.tipoServicio } : {}),
  };

  // Mismo criterio que el portal del cliente: el envío queda deshabilitado hasta que la
  // ruta, el tipo de escolta y la fecha y hora estén completos. El cliente es propio de
  // Operación.
  const puedeEnviar =
    clienteId.trim() !== '' && ruta.completa && servicio.completo && fechaHora.estado === 'valido';

  const confirmar = async () => {
    if (envioEnCurso.current || !puedeEnviar) return;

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
        // Un solo aviso a la vez, como antes: un segundo 403 no lo duplica.
        if (!avisos.some((aviso) => aviso.mensaje === MENSAJE_SIN_PERMISO)) {
          avisar(MENSAJE_SIN_PERMISO);
        }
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
      {avisoSesionFinalizada && (
        <Alert variant="danger">Tu sesión finalizó. La información capturada no se envió.</Alert>
      )}
      <ContenedorAvisos avisos={avisos} onCerrar={cerrarAviso} />
      <PageHeader
        breadcrumb={
          <Breadcrumb
            items={[{ label: 'Viajes', href: '/viajes', as: EnlaceRuta }, { label: 'Crear viaje' }]}
          />
        }
        title="Crear viaje por Operación"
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
                  disabled={c.enviando}
                />
              </FormSection>

              <Divider />

              <SeccionRuta
                ruta={ruta}
                errores={errores}
                onLimpiarError={(campo) => setErrores((actuales) => quitarError(actuales, campo))}
                deshabilitado={c.enviando}
              />

              <Divider />

              <SeccionServicioEscolta servicio={servicio} deshabilitado={c.enviando} />

              <Divider />

              <FormSection title="Programación" description="Cuándo inicia el servicio.">
                <FormRow columns={2}>
                  <FormField label="Fecha del servicio" error={errorFecha} required>
                    <DateInput
                      value={fecha}
                      onChange={setFecha}
                      displayFormat="AAAA Mmm DD"
                      disabled={c.enviando}
                    />
                  </FormField>
                  <FormField label="Hora del servicio" error={errorHora} required>
                    <TimePicker
                      value={hora}
                      onChange={setHora}
                      format="12h"
                      disabled={c.enviando}
                    />
                  </FormField>
                </FormRow>
              </FormSection>

              <Divider />

              <FormSection
                title="Unidades del roster (opcional)"
                description="Asigna desde ahora unidades completas de la escolta."
              >
                <p className="ui-text-body-sm" style={{ color: 'var(--ui-color-text-muted)' }}>
                  Selecciona unidades completas. La aptitud es informativa y no bloquea por sí sola.
                </p>
                <RosterUnidades
                  unidades={c.unidades}
                  clienteId={clienteId}
                  nombresCliente={nombresDeClientes(c.clientes)}
                  cargando={c.cargandoUnidades}
                  error={c.errorUnidades}
                  seleccionadas={unidadesIds}
                  enviando={c.enviando}
                  onSelectionChange={setUnidadesIds}
                  onReintentar={c.reintentarUnidades}
                />
              </FormSection>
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
            fechaHora={fechaHora.estado === 'valido' ? fechaHora.iso : ''}
          />
          {errorEnvio && <Alert variant="danger">{errorEnvio}</Alert>}
          {resultado && (
            <ResultadoCreacion
              resultado={resultado}
              onContinuar={(id) => void navigate({ to: '/viajes/$id', params: { id } })}
            />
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
              disabled={c.enviando || !sesion || !puedeEnviar}
            >
              Confirmar creación
            </Button>
          </Inline>
        </Stack>
      </div>
    </Stack>
  );
}

export default CrearViaje;
