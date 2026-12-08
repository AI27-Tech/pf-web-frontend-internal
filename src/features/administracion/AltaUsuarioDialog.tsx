import { useReducer, useState, type FormEvent } from 'react';
import {
  Alert,
  Button,
  Form,
  FormField,
  FormRow,
  Input,
  Modal,
  Radio,
  Select,
  Stack,
} from '@ai27-tech/ui';
import { Rol } from '@ai27-tech/contracts/roles';

import { BloqueError } from '@/components/feedback/BloqueError';
import { GrupoRadios } from '@/components/formularios/GrupoRadios';
import { useAdministracionPort } from '@/context/AdministracionContext';
import { useSession } from '@/context/SessionContext';
import { OPCIONES_ROL } from '@/lib/contracts/administracion';

import { useInvalidarAdministracion, useOrganizaciones } from './consultasAdministracion';
import { clasificarFallo, ErrorIdentificadorDuplicado, textoDeFallo } from './clasificarError';
import { estaPendienteFormulario, reducirDialogoFormulario } from './dialogoFormularioReducer';
import { ETIQUETAS_ROL } from '@/lib/etiquetasRol';
import { mensajesDeExito, TEXTOS_ADMINISTRACION as TEXTOS } from './mensajes';
import { organizacionesOfrecibles } from './validacion';
import { useAlAbrir } from './useAlAbrir';
import { claveEnvio, type EnvioUnico } from './useEnvioUnico';
import { validarAlta, type CampoAlta } from './validacion';

interface AltaUsuarioDialogProps {
  readonly abierto: boolean;
  readonly onCerrar: () => void;
  readonly envio: EnvioUnico;
  readonly onAlta: (mensaje: string) => void;
}

/**
 * Alta de usuario (R3). Organización solo para `cliente`; al cambiar a un rol interno
 * se descarta la organización capturada. Nunca captura `tenant_id`. Ante cualquier
 * error conserva lo capturado. El identificador duplicado va junto a su campo; una
 * organización inválida va junto al selector y recarga las organizaciones.
 */
export function AltaUsuarioDialog({ abierto, onCerrar, envio, onAlta }: AltaUsuarioDialogProps) {
  const port = useAdministracionPort();
  const { sesion } = useSession();
  const organizaciones = useOrganizaciones();
  const invalidar = useInvalidarAdministracion();

  const [estado, despachar] = useReducer(reducirDialogoFormulario, 'cerrado');
  const [nombre, setNombre] = useState('');
  const [identificadorUsuario, setIdentificadorUsuario] = useState('');
  const [rol, setRol] = useState<Rol | null>(null);
  const [organizacionId, setOrganizacionId] = useState<string | null>(null);
  const [errores, setErrores] = useState<Partial<Record<CampoAlta, string>>>({});
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);

  useAlAbrir(abierto, () => {
    despachar('abrir');
    setNombre('');
    setIdentificadorUsuario('');
    setRol(null);
    setOrganizacionId(null);
    setErrores({});
    setErrorGeneral(null);
  });

  const pendiente = estaPendienteFormulario(estado);
  const clave = claveEnvio('altaUsuario', 'nuevo');
  const ofrecibles = organizacionesOfrecibles(organizaciones.data ?? []);
  const cargandoOrganizaciones = organizaciones.isLoading;

  const elegirRol = (nuevo: Rol) => {
    setRol(nuevo);
    // Un rol interno no lleva organización: se descarta la que estuviera capturada.
    if (nuevo !== Rol.Cliente) setOrganizacionId(null);
  };

  const cerrar = () => {
    despachar('cerrar');
    onCerrar();
  };

  const crear = async (evento: FormEvent) => {
    evento.preventDefault();
    if (pendiente || envio.enCurso(clave)) return;

    const validacion = validarAlta(
      { nombre, identificadorUsuario, rol, organizacionId },
      organizaciones.data ?? [],
    );
    if (!validacion.valido) {
      setErrores(validacion.errores);
      setErrorGeneral(null);
      despachar('fallo_de_campo');
      return;
    }

    setErrores({});
    setErrorGeneral(null);
    despachar('enviar');
    try {
      const token = sesion?.accessToken ?? '';
      const resultado = await envio.enviar(clave, () =>
        port.altaUsuario(validacion.comando, token),
      );
      if (!resultado.enviado) return;

      despachar('exito');
      onAlta(mensajesDeExito('altaUsuario'));
      await invalidar();
      onCerrar();
    } catch (fallo) {
      const clasificado = clasificarFallo('altaUsuario', fallo);
      despachar('fallo_general');
      if (clasificado instanceof ErrorIdentificadorDuplicado) {
        setErrores({ identificadorUsuario: TEXTOS.identificadorDuplicado });
      } else {
        // Una organización inactiva llega como 400 genérico (`altaSujeto`, bff.yaml tracer.48):
        // sin código propio no se señala el campo; se dice el rechazo de los datos.
        setErrorGeneral(textoDeFallo(clasificado));
      }
    }
  };

  return (
    <Modal
      open={abierto}
      onClose={() => {
        if (!pendiente) cerrar();
      }}
      title={TEXTOS.altaTitulo}
      closeOnEsc={!pendiente}
      closeOnOverlayClick={!pendiente}
      showCloseButton={!pendiente}
      footer={
        <>
          <Button variant="outline" onClick={cerrar} disabled={pendiente}>
            {TEXTOS.cancelar}
          </Button>
          <Button variant="primary" type="submit" form="alta-usuario-form" disabled={pendiente}>
            {pendiente ? TEXTOS.enviando : TEXTOS.altaCrear}
          </Button>
        </>
      }
    >
      <Form id="alta-usuario-form" onSubmit={(evento) => void crear(evento)} noValidate>
        <Stack gap={3}>
          <FormRow columns={2}>
            <FormField
              label={TEXTOS.altaNombre}
              htmlFor="alta-nombre"
              required
              error={errores.nombre}
            >
              <Input
                id="alta-nombre"
                value={nombre}
                onChange={(evento) => setNombre(evento.target.value)}
                state={errores.nombre ? 'error' : undefined}
                disabled={pendiente}
              />
            </FormField>
            <FormField
              label={TEXTOS.altaIdentificador}
              htmlFor="alta-identificador"
              required
              error={errores.identificadorUsuario}
            >
              <Input
                id="alta-identificador"
                value={identificadorUsuario}
                onChange={(evento) => setIdentificadorUsuario(evento.target.value)}
                state={errores.identificadorUsuario ? 'error' : undefined}
                disabled={pendiente}
                autoComplete="off"
              />
            </FormField>
          </FormRow>
          <FormField label={TEXTOS.altaRol} required error={errores.rol}>
            <GrupoRadios etiqueta={TEXTOS.altaRol}>
              {OPCIONES_ROL.map((opcion) => (
                <Radio
                  key={opcion}
                  name="alta-rol"
                  value={opcion}
                  label={ETIQUETAS_ROL[opcion]}
                  checked={rol === opcion}
                  disabled={pendiente}
                  invalid={Boolean(errores.rol)}
                  onChange={() => elegirRol(opcion)}
                />
              ))}
            </GrupoRadios>
          </FormField>
          {rol === Rol.Cliente &&
            (organizaciones.isError ? (
              <BloqueError
                mensaje={TEXTOS.organizacionesNoCargadas}
                onReintentar={() => void organizaciones.refetch()}
              />
            ) : !cargandoOrganizaciones && ofrecibles.length === 0 ? (
              <Alert variant="info">{TEXTOS.sinOrganizaciones}</Alert>
            ) : (
              <FormField
                label={TEXTOS.altaOrganizacion}
                htmlFor="alta-organizacion"
                required
                error={errores.organizacionId}
              >
                <Select
                  id="alta-organizacion"
                  variant="searchable"
                  options={ofrecibles.map((organizacion) => ({
                    value: organizacion.id,
                    label: organizacion.nombre,
                  }))}
                  placeholder={
                    cargandoOrganizaciones
                      ? TEXTOS.altaOrganizacionCargando
                      : TEXTOS.altaOrganizacionPlaceholder
                  }
                  value={organizacionId ?? ''}
                  onChange={(valor) => setOrganizacionId(String(valor))}
                  state={errores.organizacionId ? 'error' : undefined}
                  disabled={pendiente || cargandoOrganizaciones}
                />
              </FormField>
            ))}
          {errorGeneral && <Alert variant="danger">{errorGeneral}</Alert>}
        </Stack>
      </Form>
    </Modal>
  );
}
