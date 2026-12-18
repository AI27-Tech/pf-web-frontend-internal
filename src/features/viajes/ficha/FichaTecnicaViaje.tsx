/*
 * Ficha técnica del viaje (E8-T12).
 *
 * La vista separa datos conocidos, captura incremental y el histórico. El
 * formulario solo serializa los campos publicados por tracer.21. La escolta es la
 * asignación vigente del viaje (`obtenerAsignacion`, tracer.39), en solo lectura.
 */

import { Grid, Stack } from '@ai27-tech/ui';
import { useNavigate } from '@tanstack/react-router';

import { RequiereCapacidad } from '@/components/permisos/RequiereCapacidad';
import { useSession } from '@/context/SessionContext';
import { puede } from '@/lib/permisos';

import { DatosViaje } from './DatosViaje';
import { EscoltaFicha } from './EscoltaFicha';
import {
  DelegacionSesion,
  EstadoCargando,
  EstadoError,
  EstadoVacio,
  SinPermiso,
  ViajeNoEncontrado,
} from './estadosPantalla';
import { FichaSeccion } from './FichaSeccion';
import { useFichaTecnica } from './useFichaTecnica';

export interface FichaTecnicaViajeProps {
  readonly id: string;
}

/**
 * Ficha técnica del viaje. Los hooks de datos viven en `ContenidoFicha`, que solo se monta
 * con `viaje.ficha.ver`: EJE y REA ven "sin permiso" y no se pide la ficha ni la escolta (E7).
 */
export function FichaTecnicaViaje({ id }: FichaTecnicaViajeProps) {
  return (
    <RequiereCapacidad capacidad="viaje.ficha.ver">
      <ContenidoFicha id={id} />
    </RequiereCapacidad>
  );
}

function ContenidoFicha({ id }: FichaTecnicaViajeProps) {
  const { usuario } = useSession();
  const f = useFichaTecnica(id);
  const navigate = useNavigate();
  // JO la ve en solo lectura; editar es de quien tiene `viaje.ficha.editar` (M5).
  const puedeEditar = puede(usuario?.rol, 'viaje.ficha.editar');

  if (f.esNoAutorizado) {
    return <DelegacionSesion id={id} />;
  }

  if (f.esProhibido) {
    return <SinPermiso onVolver={() => void navigate({ to: '/viajes/$id', params: { id } })} />;
  }

  // Un 404 del detalle o de la ficha es "no encontrado": el viaje no existe o queda fuera
  // del alcance.
  if (f.esNoEncontrado) {
    return <ViajeNoEncontrado onVolver={() => void navigate({ to: '/viajes' })} />;
  }

  if (f.error) {
    return <EstadoError onReintentar={f.reintentar} />;
  }

  if (f.cargando) {
    return <EstadoCargando />;
  }

  if (!f.detalle) {
    return <EstadoVacio mensaje="No hay datos disponibles para este viaje." />;
  }

  const viaje = f.detalle.viaje;

  return (
    <Grid minItemWidth="22rem" gap={4}>
      <Stack gap={4}>
        <DatosViaje viaje={viaje} />

        <EscoltaFicha
          unidades={f.escolta}
          cargando={f.cargandoEscolta}
          error={f.errorEscolta}
          onReintentar={f.reintentarEscolta}
        />
      </Stack>

      <Stack gap={4}>
        <FichaSeccion key={id} viajeId={id} f={f} puedeEditar={puedeEditar} />
      </Stack>
    </Grid>
  );
}
