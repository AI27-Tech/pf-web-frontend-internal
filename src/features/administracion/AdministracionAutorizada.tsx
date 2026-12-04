import { useRef, useState, type ReactNode } from 'react';
import { Building2, Plus, PlugZap, Users, type LucideIcon } from 'lucide-react';
import {
  Button,
  EmptyState,
  Stack,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Toast,
  ToastContainer,
} from '@ai27-tech/ui';

import { useAdministracionPort } from '@/context/AdministracionContext';
import { useSession } from '@/context/SessionContext';
import { puede, type Capacidad } from '@/lib/permisos';

import { AltaUsuarioDialog } from './AltaUsuarioDialog';
import { PanelUsuario } from './PanelUsuario';
import { SeccionOrganizaciones } from './SeccionOrganizaciones';
import { SeccionUsuarios } from './SeccionUsuarios';
import { TEXTOS_ADMINISTRACION as TEXTOS } from './mensajes';
import { useEnvioUnico } from './useEnvioUnico';

export type SeccionAdministracion = 'usuarios' | 'organizaciones';

interface Aviso {
  readonly id: number;
  readonly texto: string;
  readonly tipo: 'exito' | 'error';
}

interface AdministracionAutorizadaProps {
  /**
   * Encabezado de la pantalla. Recibe las acciones de la sección (el botón de alta) porque su
   * estado vive aquí y el encabezado lo pinta Administracion.
   */
  readonly encabezado: (acciones: ReactNode) => ReactNode;
  readonly seccion: SeccionAdministracion;
  /** Usuario abierto desde `?usuario=`. Si existe, se muestra su detalle. */
  readonly usuarioId: string | null;
  readonly onCambiarSeccion: (seccion: SeccionAdministracion) => void;
  readonly onAbrirUsuario: (id: string | null) => void;
}

const SECCIONES: readonly {
  readonly id: SeccionAdministracion;
  readonly etiqueta: string;
  readonly icono: LucideIcon;
  /** Capacidad de la política que muestra la pestaña (afordancia; la autoridad es el `bff`). */
  readonly capacidad: Capacidad;
}[] = [
  {
    id: 'usuarios',
    etiqueta: TEXTOS.usuariosTitulo,
    icono: Users,
    capacidad: 'administracion.usuarios',
  },
  {
    id: 'organizaciones',
    etiqueta: TEXTOS.organizacionesTitulo,
    icono: Building2,
    capacidad: 'administracion.organizaciones',
  },
];

/**
 * Contenido de la administración para quien tiene el rol. Cada sección muestra el
 * estado de brecha si el puerto no publica su capacidad. El cerrojo de envío vive
 * aquí: sobrevive al cierre de los diálogos, y la revocación en curso sigue visible.
 * No decide nada con el rol local: ese control vive en `Administracion`.
 */
export function AdministracionAutorizada({
  encabezado,
  seccion: seccionPedida,
  usuarioId,
  onCambiarSeccion,
  onAbrirUsuario,
}: AdministracionAutorizadaProps) {
  const port = useAdministracionPort();
  const { usuario } = useSession();
  const envio = useEnvioUnico();
  const [avisos, setAvisos] = useState<readonly Aviso[]>([]);
  const [altaAbierta, setAltaAbierta] = useState(false);
  const [altaOrganizacionAbierta, setAltaOrganizacionAbierta] = useState(false);
  const contador = useRef(0);

  const aviso = (texto: string, tipo: 'exito' | 'error') => {
    if (!texto) return;
    contador.current += 1;
    const id = contador.current;
    setAvisos((previos) => [...previos, { id, texto, tipo }]);
  };

  const secciones = SECCIONES.filter((item) => puede(usuario?.rol, item.capacidad));
  // Una sección sin la capacidad del rol (p. ej. desde `?seccion=`) cae en la primera permitida.
  const seccion =
    secciones.some((item) => item.id === seccionPedida) || secciones[0] === undefined
      ? seccionPedida
      : secciones[0].id;

  const publicada =
    seccion === 'usuarios' ? port.capacidades.usuarios : port.capacidades.organizaciones;

  const contenido = () => {
    if (!publicada) {
      return (
        <EmptyState
          icon={<PlugZap aria-hidden />}
          title={TEXTOS.seccionNoPublicadaTitulo}
          description={TEXTOS.seccionNoPublicada}
        />
      );
    }
    if (seccion === 'organizaciones') {
      return (
        <SeccionOrganizaciones
          envio={envio}
          onAviso={aviso}
          crearAbierto={altaOrganizacionAbierta}
          onCrear={() => setAltaOrganizacionAbierta(true)}
          onCerrarCrear={() => setAltaOrganizacionAbierta(false)}
        />
      );
    }
    if (usuarioId !== null) {
      return <PanelUsuario usuarioId={usuarioId} envio={envio} onAviso={aviso} />;
    }
    return (
      <>
        <SeccionUsuarios
          onAbrirUsuario={(id) => onAbrirUsuario(id)}
          onNuevoUsuario={() => setAltaAbierta(true)}
        />
        <AltaUsuarioDialog
          abierto={altaAbierta}
          onCerrar={() => setAltaAbierta(false)}
          envio={envio}
          onAlta={(mensaje) => aviso(mensaje, 'exito')}
        />
      </>
    );
  };

  // El alta de usuario solo aplica al listado; el detalle de un usuario no tiene acción de alta.
  const acciones = !publicada ? null : seccion === 'organizaciones' ? (
    <Button
      variant="primary"
      startIcon={<Plus aria-hidden="true" size={16} />}
      onClick={() => setAltaOrganizacionAbierta(true)}
    >
      {TEXTOS.nuevaOrganizacion}
    </Button>
  ) : usuarioId === null ? (
    <Button
      variant="primary"
      startIcon={<Plus aria-hidden="true" size={16} />}
      onClick={() => setAltaAbierta(true)}
    >
      {TEXTOS.nuevoUsuario}
    </Button>
  ) : null;

  return (
    <Stack gap={4}>
      {encabezado(acciones)}
      <Tabs value={seccion} onChange={(valor) => onCambiarSeccion(valor as SeccionAdministracion)}>
        <TabList aria-label={TEXTOS.seccionesAdministracion}>
          {secciones.map((item) => (
            <Tab key={item.id} value={item.id} icon={<item.icono size={16} aria-hidden />}>
              {item.etiqueta}
            </Tab>
          ))}
        </TabList>
        <TabPanel value={seccion}>{contenido()}</TabPanel>
      </Tabs>

      <ToastContainer position="bottom-right">
        {avisos.map((item) => (
          <Toast
            key={item.id}
            variant={item.tipo === 'exito' ? 'success' : 'error'}
            duration={6000}
            onClose={() =>
              setAvisos((previos) => previos.filter((previo) => previo.id !== item.id))
            }
          >
            {item.texto}
          </Toast>
        ))}
      </ToastContainer>
    </Stack>
  );
}
