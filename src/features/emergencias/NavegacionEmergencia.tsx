/*
 * Pestañas de las secciones de la emergencia: detalle y bitácora (@ai27-tech/ui `Tabs`).
 * Cada sección es su propia ruta; la pestaña activa la marca `actual`.
 */
import { Tab, TabList, Tabs } from '@ai27-tech/ui';
import { useNavigate } from '@tanstack/react-router';

export type SeccionEmergencia = 'detalle' | 'bitacora';

export interface NavegacionEmergenciaProps {
  readonly id: string;
  readonly actual: SeccionEmergencia;
}

export function NavegacionEmergencia({ id, actual }: NavegacionEmergenciaProps) {
  const navigate = useNavigate();
  const irA = (destino: SeccionEmergencia) =>
    destino === 'detalle'
      ? navigate({ to: '/emergencias/$id', params: { id } })
      : navigate({ to: '/emergencias/$id/bitacora', params: { id } });

  return (
    <Tabs
      value={actual}
      onChange={(valor) => {
        if (valor !== actual) void irA(valor as SeccionEmergencia);
      }}
    >
      <TabList aria-label="Secciones de la emergencia">
        <Tab value="detalle">Detalle</Tab>
        <Tab value="bitacora">Bitácora</Tab>
      </TabList>
    </Tabs>
  );
}
