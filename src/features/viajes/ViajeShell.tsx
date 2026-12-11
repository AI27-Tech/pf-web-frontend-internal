/*
 * Cascarón de las vistas del viaje (E8-T8 / E8-T13).
 *
 * Dibuja el encabezado con el título de la sección, el estado y las condiciones del
 * viaje, la activación de emergencia y las pestañas. El contenido de cada sección va
 * en `children`. Lo monta la ruta padre `/viajes/$id`; las pruebas lo montan igual.
 */
import { useState, type ReactNode } from 'react';
import { Badge, Breadcrumb, Inline, PageHeader, Stack } from '@ai27-tech/ui';
import { EnlaceRuta } from '@/components/layout/EnlaceRuta';
import { useSession } from '@/context/SessionContext';
import { EstadoViajeBadge } from './EstadoViajeBadge';
import { etiquetaCondicion, varianteCondicion } from './etiquetas';
import {
  AccionEmergencia,
  type AvisoEmergencia,
} from '@/features/emergencias/activacion/AccionEmergencia';
import {
  MOTIVO_ACTIVACION_FUERA_DE_RECORRIDO,
  puedeActivar,
  puedeMostrarActivacion,
} from '@/features/emergencias/afordancias';
import { useDetalleViaje } from './detalle/useDetalleViaje';
import { ActivacionEmergenciaContext } from './activacionEmergenciaContexto';
import { NavegacionViaje, type SeccionViaje } from './NavegacionViaje';
import type { EmergenciaViaje } from '@/lib/contracts/emergencias';

/** Etiqueta de cada sección distinta del detalle, usada en la migaja y el título. */
const ETIQUETA_SECCION: Record<Exclude<SeccionViaje, 'detalle'>, string> = {
  ficha: 'Ficha técnica',
  historico: 'Histórico',
  expediente: 'Expediente',
};

export interface ViajeShellProps {
  readonly id: string;
  readonly seccion: SeccionViaje;
  readonly children: ReactNode;
}

export function ViajeShell({ id, seccion, children }: ViajeShellProps) {
  const { usuario } = useSession();
  const d = useDetalleViaje(id);
  const [casoActivado, setCasoActivado] = useState<EmergenciaViaje | null>(null);
  const [avisoEmergencia, setAvisoEmergencia] = useState<AvisoEmergencia | null>(null);

  const viaje = d.viaje;
  // Si una lectura posterior pierde acceso, no se conservan en el encabezado el
  // estado ni las condiciones de la respuesta anterior (E2-T14, R4).
  const viajeVisible = d.esNoAutorizado || d.esProhibido || d.esNoEncontrado ? null : viaje;

  const titulo =
    seccion === 'detalle'
      ? `Detalle del Viaje: ${id}`
      : seccion === 'ficha'
        ? 'Ficha técnica del viaje'
        : seccion === 'historico'
          ? `Histórico del viaje: ${id}`
          : 'Expediente del viaje';

  const migas =
    seccion === 'detalle'
      ? [{ label: 'Viajes', href: '/viajes', as: EnlaceRuta }, { label: `Viaje ${id}` }]
      : [
          { label: 'Viajes', href: '/viajes', as: EnlaceRuta },
          { label: `Viaje ${id}`, href: `/viajes/${id}`, as: EnlaceRuta },
          { label: ETIQUETA_SECCION[seccion] },
        ];

  return (
    <ActivacionEmergenciaContext.Provider
      value={{
        casoActivado,
        aviso: avisoEmergencia,
        cerrarAviso: () => setAvisoEmergencia(null),
      }}
    >
      <Stack gap={4}>
        <PageHeader
          title={
            <Inline gap={2} align="center">
              <span>{titulo}</span>
              {viajeVisible && (
                <EstadoViajeBadge data-testid="estado-viaje" estado={viajeVisible.estado} />
              )}
              {viajeVisible && d.condicionesActivas.length === 0 && (
                <Badge variant="neutral">Sin incidencias</Badge>
              )}
              {viajeVisible &&
                d.condicionesActivas.map((c) => (
                  <Badge key={c.tipo} variant={varianteCondicion(c.tipo)} dot>
                    {etiquetaCondicion(c.tipo)}
                  </Badge>
                ))}
            </Inline>
          }
          breadcrumb={<Breadcrumb items={migas} />}
          actions={
            viajeVisible && usuario && puedeMostrarActivacion(usuario.rol, viajeVisible.estado) ? (
              <AccionEmergencia
                viajeId={id}
                onActivada={setCasoActivado}
                onAviso={setAvisoEmergencia}
                onViajeTerminal={() => void d.reintentar()}
                motivoDeshabilitada={
                  puedeActivar(usuario.rol, viajeVisible.estado)
                    ? null
                    : MOTIVO_ACTIVACION_FUERA_DE_RECORRIDO
                }
              />
            ) : undefined
          }
        />
        <NavegacionViaje id={id} actual={seccion} />
        {children}
      </Stack>
    </ActivacionEmergenciaContext.Provider>
  );
}
