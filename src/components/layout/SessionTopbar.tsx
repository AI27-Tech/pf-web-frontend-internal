/*
 * Topbar con la identidad de sesión del usuario: rol y alcance efectivo.
 *
 * Usa SOLO componentes y estilos de @ai27-tech/ui.
 *
 * BRECHA-CONTRATO: el usuario de la sesión (claims del JWT) no trae nombre ni correo, solo el
 * `sub`, que es un UUID. No se muestra como si fuera el nombre; mientras el contrato no lo
 * entregue, la barra muestra el rol. El identificador sigue visible en el modal de configuración.
 *
 * El alcance (cuántos clientes, no la lista) solo lo leen los roles con `alcance.leerPropio`;
 * para otro rol no se pide ni se muestra.
 *
 * Altura fija de 3.5rem para quedar alineada con el header del sidebar. El cierre de sesión
 * vive en el modal de configuración del sidebar (ver ConfiguracionModal).
 */
import { Badge, Inline } from '@ai27-tech/ui';
import { useSession } from '@/context/SessionContext';
import { useMiAlcance } from '@/features/viajes/useMiAlcance';
import { ETIQUETAS_ROL } from '@/lib/etiquetasRol';
import { puede } from '@/lib/permisos';

/** Alto de la topbar: coincide con el header del sidebar de la librería. */
const TOPBAR_HEIGHT = '3.5rem';

/** "1 cliente" / "3 clientes". */
function textoAlcance(cantidad: number): string {
  return cantidad === 1 ? '1 cliente' : `${cantidad} clientes`;
}

export function SessionTopbar() {
  const { usuario } = useSession();
  const conAlcance = puede(usuario?.rol, 'alcance.leerPropio');
  const alcance = useMiAlcance(conAlcance);

  return (
    <Inline
      gap={0}
      align="center"
      justify="end"
      wrap={false}
      style={{
        height: TOPBAR_HEIGHT,
        flex: 'none',
        borderBottom: '1px solid var(--ui-color-border)',
        backgroundColor: 'var(--ui-color-surface)',
        padding: `0 var(--ui-space-4)`,
      }}
    >
      {usuario && (
        <Inline gap={3} align="center" wrap={false}>
          {conAlcance && alcance.data && (
            <span
              className="ui-text-body-sm"
              style={{ color: 'var(--ui-color-text-muted)', whiteSpace: 'nowrap' }}
            >
              {textoAlcance(alcance.data.clientes_efectivos_ids.length)}
            </span>
          )}
          <Badge variant="primary" appearance="soft">
            {ETIQUETAS_ROL[usuario.rol]}
          </Badge>
        </Inline>
      )}
    </Inline>
  );
}
