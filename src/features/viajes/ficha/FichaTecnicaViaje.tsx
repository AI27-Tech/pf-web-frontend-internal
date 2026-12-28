/*
 * Ficha técnica del viaje (E8-T12).
 *
 * La vista separa datos conocidos, captura incremental y el histórico. El
 * formulario solo serializa los campos publicados por tracer.21. La escolta es la
 * asignación vigente del viaje (`obtenerAsignacion`, tracer.39), en solo lectura.
 */

import { Button, Grid, Stack } from '@ai27-tech/ui';
import { useNavigate } from '@tanstack/react-router';

import { EstadoError, EstadoVacio, SinPermiso, TarjetaEstado } from '@/components/estados';
import { RequiereCapacidad } from '@/components/permisos/RequiereCapacidad';
import { useSession } from '@/context/SessionContext';
import { puede } from '@/lib/permisos';

import { DatosViaje } from './DatosViaje';
import { EscoltaFicha } from './EscoltaFicha';
import { DelegacionSesion, EstadoCargando } from './estadosPantalla';
import { ViajeNoEncontrado } from '../ViajeNoEncontrado';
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
    return (
      <TarjetaEstado>
        <SinPermiso
          descripcion="No tienes permiso para ver la ficha técnica de este viaje."
          accion={
            <Button
              variant="secondary"
              type="button"
              onClick={() => void navigate({ to: '/viajes/$id', params: { id } })}
            >
              Volver al detalle
            </Button>
          }
        />
      </TarjetaEstado>
    );
  }

  // Un 404 del detalle o de la ficha es "no encontrado": el viaje no existe o queda fuera
  // del alcance.
  if (f.esNoEncontrado) {
    return (
      <ViajeNoEncontrado
        accion={
          <Button
            variant="secondary"
            type="button"
            onClick={() => void navigate({ to: '/viajes' })}
          >
            Volver a viajes
          </Button>
        }
      />
    );
  }

  if (f.error) {
    return (
      <EstadoError
        error={f.error}
        mensaje="No se pudo cargar la ficha técnica del viaje."
        onReintentar={f.reintentar}
      />
    );
  }

  if (f.cargando) {
    return <EstadoCargando />;
  }

  if (!f.detalle) {
    return (
      <TarjetaEstado>
        <EstadoVacio compacto titulo="No hay datos disponibles para este viaje." />
      </TarjetaEstado>
    );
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
