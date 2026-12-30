/*
 * Catálogos: vehículos y custodios (adelanto de E8-T16, DEC-142 #6, tracer.39).
 *
 * Leen el Jefe Operativo, el Coordinador y el Administrador (`catalogos.ver`); dan de alta y
 * editan el Coordinador y el Administrador (`catalogos.escribir`). Ocultar los botones es
 * afordancia: la autoridad es el 403 del `bff`, que deja escribir al Coordinador y al
 * Administrador (DEC-152 #3); un 403 se muestra como falta de permiso sin cerrar la sesión
 * (Requirement T2). Los demás
 * catálogos de E8-T16 (tipos, contratos y SLA) siguen pendientes.
 *
 * Cada catálogo es una pestaña. Las dos listas se piden al entrar, para que el contador de
 * cada pestaña esté listo antes de abrirla. El botón de alta vive en el encabezado de la
 * página y cambia con la pestaña ("Nuevo vehículo" / "Nuevo custodio").
 */

import { useRef, useState } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Plus } from 'lucide-react';

import {
  Alert,
  Button,
  Inline,
  PageHeader,
  Stack,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Toast,
  ToastContainer,
} from '@ai27-tech/ui';

import { RequiereCapacidad } from '@/components/permisos/RequiereCapacidad';
import { useSession } from '@/context/SessionContext';
import type { Custodio, Vehiculo } from '@/lib/contracts/catalogos';
import { puede } from '@/lib/permisos';

import { puedeEnlazarMotive } from './afordancias';
import { AvisoSinEnlazarParcial } from './enlaceMotive/AvisoSinEnlazarParcial';
import { ContadorSinEnlazar } from './enlaceMotive/ContadorSinEnlazar';
import { SeccionCustodios } from './SeccionCustodios';
import { SeccionVehiculos } from './SeccionVehiculos';
import { useCustodios, useVehiculos } from './useCatalogos';

type Pestana = 'vehiculos' | 'custodios';

const TEXTO_NUEVO: Record<Pestana, string> = {
  vehiculos: 'Nuevo vehículo',
  custodios: 'Nuevo custodio',
};

interface Aviso {
  readonly id: number;
  readonly texto: string;
}

/** Cantidad para el contador de la pestaña; sin número mientras carga o si falló. */
function contador(lista: UseQueryResult<unknown[], Error>): number | undefined {
  return lista.data?.length;
}

export function Catalogos() {
  const { usuario } = useSession();
  const ve = puede(usuario?.rol, 'catalogos.ver');
  const escribe = ve && puede(usuario?.rol, 'catalogos.escribir');
  const enlaza = ve && puedeEnlazarMotive(usuario?.rol);
  // Sin `catalogos.ver` no se pide nada: los hooks quedan deshabilitados.
  const vehiculos = useVehiculos(ve);
  const custodios = useCustodios(ve);
  const [pestana, setPestana] = useState<Pestana>('vehiculos');
  // El contador cuenta vehículos de Motive: solo tiene sentido en la pestaña «Vehículos».
  const verContador = enlaza && pestana === 'vehiculos';
  const [alta, setAlta] = useState(false);

  // Si la lista de la pestaña no cargó (p. ej. 403), dar de alta tampoco procede.
  const listaActiva = pestana === 'vehiculos' ? vehiculos : custodios;
  const puedeAgregar = escribe && !listaActiva.error;

  return (
    <Stack gap={4}>
      <PageHeader
        title="Catálogos"
        actions={
          (verContador || puedeAgregar) && (
            <Inline gap={3} align="center">
              {verContador && <ContadorSinEnlazar />}
              {puedeAgregar && (
                <Button
                  variant="primary"
                  startIcon={<Plus aria-hidden="true" size={16} />}
                  onClick={() => setAlta(true)}
                >
                  {TEXTO_NUEVO[pestana]}
                </Button>
              )}
            </Inline>
          )
        }
      />
      <RequiereCapacidad capacidad="catalogos.ver">
        <CatalogosAutorizados
          vehiculos={vehiculos}
          custodios={custodios}
          escribe={escribe}
          enlaza={enlaza}
          pestana={pestana}
          onPestana={setPestana}
          alta={alta}
          onAltaCerrada={() => setAlta(false)}
        />
      </RequiereCapacidad>
    </Stack>
  );
}

function CatalogosAutorizados({
  vehiculos,
  custodios,
  escribe,
  enlaza,
  pestana,
  onPestana,
  alta,
  onAltaCerrada,
}: {
  readonly vehiculos: UseQueryResult<Vehiculo[], Error>;
  readonly custodios: UseQueryResult<Custodio[], Error>;
  readonly escribe: boolean;
  readonly enlaza: boolean;
  readonly pestana: Pestana;
  readonly onPestana: (pestana: Pestana) => void;
  readonly alta: boolean;
  readonly onAltaCerrada: () => void;
}) {
  const [avisos, setAvisos] = useState<readonly Aviso[]>([]);
  const siguienteAviso = useRef(0);

  const avisar = (texto: string) => {
    siguienteAviso.current += 1;
    const nuevo = { id: siguienteAviso.current, texto };
    setAvisos((previos) => [...previos, nuevo]);
  };

  return (
    <>
      {enlaza && pestana === 'vehiculos' && <AvisoSinEnlazarParcial />}
      <Tabs value={pestana} onChange={(valor) => onPestana(valor as Pestana)}>
        <TabList>
          <Tab value="vehiculos" badge={contador(vehiculos)}>
            Vehículos
          </Tab>
          <Tab value="custodios" badge={contador(custodios)}>
            Custodios
          </Tab>
        </TabList>
        <TabPanel value="vehiculos">
          <SeccionVehiculos
            lista={vehiculos}
            escribe={escribe}
            enlaza={enlaza}
            alta={alta && pestana === 'vehiculos'}
            onAltaCerrada={onAltaCerrada}
            onAviso={avisar}
          />
        </TabPanel>
        <TabPanel value="custodios">
          <SeccionCustodios
            lista={custodios}
            escribe={escribe}
            alta={alta && pestana === 'custodios'}
            onAltaCerrada={onAltaCerrada}
            onAviso={avisar}
          />
        </TabPanel>
      </Tabs>
      <Alert variant="info">Los demás catálogos (tipos, contratos y SLA) llegan con E8-T16.</Alert>
      <ToastContainer position="bottom-right">
        {avisos.map((aviso) => (
          <Toast
            key={aviso.id}
            variant="success"
            duration={6000}
            onClose={() => setAvisos((previos) => previos.filter((p) => p.id !== aviso.id))}
          >
            {aviso.texto}
          </Toast>
        ))}
      </ToastContainer>
    </>
  );
}
