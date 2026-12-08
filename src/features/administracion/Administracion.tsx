import type { ReactNode } from 'react';
import { Alert, Breadcrumb, PageHeader, Stack } from '@ai27-tech/ui';

import { useSession } from '@/context/SessionContext';

import { AdministracionAutorizada, type SeccionAdministracion } from './AdministracionAutorizada';
import { TEXTOS_ADMINISTRACION as TEXTOS } from './mensajes';
import { puedeAdministrar } from './puedeAdministrar';

interface AdministracionProps {
  readonly seccion: SeccionAdministracion;
  readonly usuarioId: string | null;
  readonly onCambiarSeccion: (seccion: SeccionAdministracion) => void;
  readonly onAbrirUsuario: (id: string | null) => void;
}

/**
 * Pantalla `/administracion` (E8-T19). El título siempre es visible. Sin sesión o
 * con un rol distinto de `administrador`, muestra el aviso de acceso no autorizado y
 * no monta `AdministracionAutorizada`: no hay controles, ni consultas, ni llamadas
 * al puerto.
 *
 * En el detalle de un usuario, la ruta del encabezado sustituye al botón "Volver".
 */
export function Administracion({
  seccion,
  usuarioId,
  onCambiarSeccion,
  onAbrirUsuario,
}: AdministracionProps) {
  const { usuario } = useSession();
  const autorizado = usuario !== null && puedeAdministrar(usuario.rol);
  const enDetalleDeUsuario = autorizado && seccion === 'usuarios' && usuarioId !== null;

  const encabezado = (acciones?: ReactNode) => (
    <PageHeader
      title={
        <span id="administracion-titulo" tabIndex={-1}>
          Administración
        </span>
      }
      description={autorizado ? TEXTOS.administracionDescripcion : undefined}
      breadcrumb={
        enDetalleDeUsuario ? (
          <Breadcrumb
            items={[
              { label: TEXTOS.usuariosTitulo, onClick: () => onAbrirUsuario(null) },
              { label: TEXTOS.detalleUsuario },
            ]}
          />
        ) : undefined
      }
      actions={acciones}
    />
  );

  return (
    <section aria-labelledby="administracion-titulo">
      {autorizado ? (
        <AdministracionAutorizada
          encabezado={encabezado}
          seccion={seccion}
          usuarioId={usuarioId}
          onCambiarSeccion={onCambiarSeccion}
          onAbrirUsuario={onAbrirUsuario}
        />
      ) : (
        <Stack gap={4}>
          {encabezado()}
          <Alert variant="danger">{TEXTOS.accesoNoAutorizado}</Alert>
        </Stack>
      )}
    </section>
  );
}
