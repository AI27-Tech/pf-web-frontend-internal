/*
 * Sección "Posición de la escolta" del detalle del viaje (DEC-159, corte C).
 *
 * Maqueta inicial para que Angel la retome. Reglas del brief:
 * - Lista vacía = estado vacío, no error (viaje no en curso o sin posición).
 * - Sin etiqueta `Stale` (DEC-159 #16.9): hora de `located_at` y antigüedad relativa.
 * - Roles sin acceso no ven la sección (por rol en front y, si el BFF dice 403, también).
 * - `503` degradado: aviso, la pantalla sigue.
 */

import { lazy, Suspense, useMemo } from 'react';
import { Alert, Card, CardBody, CardHeader, EmptyState, Skeleton, Stack } from '@ai27-tech/ui';

import { BloqueError } from '@/components/feedback/BloqueError';
import { ApiError, esNoEncontrado, esProhibido } from '@/lib/api/errors';
import type { PosicionUnidad } from '@/lib/contracts/posiciones';
import type { Unidad } from '@/lib/contracts/unidades';
import { EstadoViaje } from '@/lib/contracts/viajeDetalle';
import { formatearFechaHora, formatearRelativo } from '@/lib/fechas';
import { puede } from '@/lib/permisos';
import { vehiculoLegible } from '../unidadLegible';
import { textoRumbo, textoVelocidad } from './formatoPosicion';
import { usePosicionesViaje } from './usePosicionesViaje';

const MapaPosiciones = lazy(() => import('./MapaPosiciones'));

/** Estados en curso del viaje (brief del corte C): solo en ellos hay polling. */
const ESTADOS_EN_CURSO: readonly string[] = [
  EstadoViaje.EnEmbarque,
  EstadoViaje.EnTransito,
  EstadoViaje.EnDestino,
  EstadoViaje.EnDescarga,
];

export interface SeccionPosicionesViajeProps {
  readonly viajeId: string;
  readonly rol: string | null | undefined;
  readonly estado: string;
}

export function SeccionPosicionesViaje({ viajeId, rol, estado }: SeccionPosicionesViajeProps) {
  const permitido = puede(rol, 'viaje.posiciones.ver');
  const datos = usePosicionesViaje(viajeId, {
    habilitado: permitido,
    enCurso: ESTADOS_EN_CURSO.includes(estado),
  });

  const etiquetas = useMemo(() => etiquetasEscolta(datos.escolta), [datos.escolta]);
  const marcas = useMemo(
    () =>
      datos.posiciones.map((p) => ({
        unidadId: p.unidad_id,
        etiqueta: etiquetas.get(p.unidad_id) ?? p.unidad_id,
        lat: p.lat,
        lon: p.lon,
      })),
    [datos.posiciones, etiquetas],
  );

  // El 403 del BFF es la autoridad: sin acceso, la sección no existe para este rol.
  if (!permitido || esProhibido(datos.error)) return null;

  return (
    <Card>
      <CardHeader>
        <p className="ui-text-body-sm" style={{ color: 'var(--ui-color-text)', margin: 0 }}>
          Posición de la escolta
        </p>
      </CardHeader>
      <CardBody>
        <Stack gap={3}>
          {datos.error && <AvisoError error={datos.error} onReintentar={datos.reintentar} />}
          {datos.cargando ? (
            <div aria-busy="true" aria-label="Cargando posiciones">
              <Skeleton width="100%" height="12rem" />
            </div>
          ) : marcas.length === 0 ? (
            !datos.error && (
              <EmptyState
                role="status"
                size="sm"
                title="Sin posición de la escolta"
                description="Se muestra cuando el viaje está en curso y la escolta reporta posición."
              />
            )
          ) : (
            <div
              style={{
                display: 'grid',
                gap: 'var(--ui-space-4)',
                gridTemplateColumns: 'repeat(auto-fit, minmax(18rem, 1fr))',
                alignItems: 'start',
              }}
            >
              <Suspense fallback={<Skeleton width="100%" height="20rem" />}>
                <MapaPosiciones marcas={marcas} />
              </Suspense>
              <ListaPosiciones posiciones={datos.posiciones} etiquetas={etiquetas} />
            </div>
          )}
        </Stack>
      </CardBody>
    </Card>
  );
}

/** Nombre legible de cada unidad de la escolta; la que no esté se muestra por su id. */
function etiquetasEscolta(escolta: readonly Unidad[]): ReadonlyMap<string, string> {
  return new Map(escolta.map((u) => [u.id, vehiculoLegible(u)]));
}

function AvisoError({ error, onReintentar }: { error: Error; onReintentar: () => void }) {
  if (error instanceof ApiError && error.kind === 'degradado') {
    return (
      <Alert variant="warning">
        El seguimiento GPS no está disponible por ahora. Se mostrará en cuanto se restablezca.
      </Alert>
    );
  }
  if (esNoEncontrado(error)) {
    return <EmptyState role="status" size="sm" title="Viaje no encontrado" />;
  }
  return (
    <BloqueError
      mensaje="No se pudo cargar la posición de la escolta."
      onReintentar={onReintentar}
    />
  );
}

function ListaPosiciones({
  posiciones,
  etiquetas,
}: {
  posiciones: readonly PosicionUnidad[];
  etiquetas: ReadonlyMap<string, string>;
}) {
  const ahora = new Date();
  return (
    <ul
      aria-label="Unidades de la escolta"
      style={{
        listStyle: 'none',
        margin: 0,
        padding: 0,
        display: 'grid',
        gap: 'var(--ui-space-3)',
        alignContent: 'start',
      }}
    >
      {posiciones.map((p) => (
        <li key={p.unidad_id}>
          <p className="ui-text-body-sm" style={{ color: 'var(--ui-color-text)', margin: 0 }}>
            {etiquetas.get(p.unidad_id) ?? p.unidad_id}
          </p>
          <p className="ui-text-body-xs" style={{ color: 'var(--ui-color-text-muted)', margin: 0 }}>
            {textoHoraPosicion(p.located_at, ahora)}
          </p>
          <p className="ui-text-body-xs" style={{ color: 'var(--ui-color-text-muted)', margin: 0 }}>
            {`Velocidad: ${textoVelocidad(p.velocidad, p.fuente)} · Rumbo: ${textoRumbo(p.rumbo)}`}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** Hora y antigüedad; pasadas 24 h `formatearRelativo` ya da la fecha, y no se repite. */
function textoHoraPosicion(iso: string, ahora: Date): string {
  const relativo = formatearRelativo(iso, ahora);
  return relativo.startsWith('hace')
    ? `${formatearFechaHora(iso)} (${relativo})`
    : formatearFechaHora(iso);
}
