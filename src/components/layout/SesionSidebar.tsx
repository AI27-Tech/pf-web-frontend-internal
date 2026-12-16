/*
 * Identidad de sesión del usuario en el pie del sidebar.
 *
 * BRECHA-CONTRATO: el usuario de la sesión (claims del JWT) no trae nombre ni correo, solo el
 * `sub`, que es un UUID. No se muestra como si fuera el nombre; mientras el contrato no lo
 * entregue, se muestra el rol. El identificador sigue visible en el modal de configuración.
 *
 * El alcance (cuántos clientes, no la lista) solo lo leen los roles con `alcance.leerPropio`;
 * para otro rol no se pide ni se muestra. Con el sidebar contraído solo queda el ícono, centrado.
 */
import { UserRound } from 'lucide-react';
import { SidebarItem } from '@ai27-tech/ui';
import { useSession } from '@/context/SessionContext';
import { useMiAlcance } from '@/features/viajes/useMiAlcance';
import { ETIQUETAS_ROL } from '@/lib/etiquetasRol';
import { puede } from '@/lib/permisos';

function textoAlcance(cantidad: number): string {
  return cantidad === 1 ? '1 cliente' : `${cantidad} clientes`;
}

export function SesionSidebar() {
  const { usuario } = useSession();
  const conAlcance = puede(usuario?.rol, 'alcance.leerPropio');
  const alcance = useMiAlcance(conAlcance);

  if (!usuario) return null;
  const rol = ETIQUETAS_ROL[usuario.rol];
  const clientes =
    conAlcance && alcance.data ? textoAlcance(alcance.data.clientes_efectivos_ids.length) : null;

  return (
    <div data-sesion-sidebar>
      <SidebarItem as="div" icon={<UserRound />} label={rol}>
        {clientes ? `${rol} · ${clientes}` : rol}
      </SidebarItem>
    </div>
  );
}
