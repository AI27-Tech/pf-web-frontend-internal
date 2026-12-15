/*
 * Sección "Posición de la escolta" del detalle del viaje (DEC-159, corte C).
 *
 * Maqueta inicial para que Angel la retome. Reglas del brief:
 * - Lista vacía = estado vacío, no error (viaje no en curso o sin posición).
 * - Sin etiqueta `Stale` (DEC-159 #16.9): hora de `located_at` y antigüedad relativa.
 * - Roles sin acceso no ven la sección (por rol en front y, si el BFF dice 403, también).
 * - `503` degradado: aviso, la pantalla sigue. Si había posiciones, se conservan etiquetadas
 *   «Última posición conocida» (decisión del Lead, revisión del PR #42).
 */

import { lazy, Suspense, useMemo } from 'react';
import {
  Alert,
  Badge,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Grid,
  Inline,
  Skeleton,
  Stack,
} from '@ai27-tech/ui';
import { AlertTriangle } from 'lucide-react';

import { BloqueError } from '@/components/feedback/BloqueError';
import { ApiError, esNoEncontrado, esProhibido } from '@/lib/api/errors';
import type { MovimientoEscolta, PosicionUnidad } from '@/lib/contracts/posiciones';
import type { Unidad } from '@/lib/contracts/unidades';
import { EstadoViaje } from '@/lib/contracts/viajeDetalle';
import { formatearFechaHora, formatearRelativo } from '@/lib/fechas';
import { puede } from '@/lib/permisos';
import { vehiculoLegible } from '../unidadLegible';
import {
  ETIQUETA_ULTIMA_CONOCIDA,
  textoMovimiento,
  textoRumbo,
  textoVelocidad,
} from './formatoPosicion';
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
        ultimaConocida: datos.ultimaConocida,
      })),
    [datos.posiciones, etiquetas, datos.ultimaConocida],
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
          {datos.error && (
            <AvisoError
              error={datos.error}
              conDatos={datos.ultimaConocida}
              onReintentar={datos.reintentar}
            />
          )}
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
            <Grid minItemWidth="18rem" gap={4}>
              <Suspense fallback={<Skeleton width="100%" height="20rem" />}>
                <MapaPosiciones marcas={marcas} />
              </Suspense>
              <ListaPosiciones
                posiciones={datos.posiciones}
                etiquetas={etiquetas}
                ultimaConocida={datos.ultimaConocida}
              />
            </Grid>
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

function AvisoError({
  error,
  conDatos,
  onReintentar,
}: {
  error: Error;
  conDatos: boolean;
  onReintentar: () => void;
}) {
  // El `503` o error degradado dice que el servicio no respondió, no que la escolta carezca
  // de GPS. Los demás errores conservan el error genérico con reintento.
  if (error instanceof ApiError && error.kind === 'degradado') {
    return (
      <Alert variant="warning">
        {conDatos
          ? 'No se pudo actualizar la posición de la escolta. Se muestra la última posición conocida de cada unidad.'
          : 'No se pudo consultar la posición de la escolta por ahora. Se mostrará en cuanto el servicio responda.'}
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
  ultimaConocida,
}: {
  posiciones: readonly PosicionUnidad[];
  etiquetas: ReadonlyMap<string, string>;
  ultimaConocida: boolean;
}) {
  const ahora = new Date();
  return (
    <Stack
      as="ul"
      aria-label="Unidades de la escolta"
      gap={3}
      style={{ listStyle: 'none', margin: 0, padding: 0 }}
    >
      {posiciones.map((p) => (
        <li key={p.unidad_id}>
          <p className="ui-text-body-sm" style={{ color: 'var(--ui-color-text)', margin: 0 }}>
            {etiquetas.get(p.unidad_id) ?? p.unidad_id}
          </p>
          <Inline gap={2} align="center">
            <p
              className="ui-text-body-xs"
              style={{ color: 'var(--ui-color-text-muted)', margin: 0 }}
            >
              {textoHoraPosicion(p.located_at, ahora)}
            </p>
            <EstadoMovimiento movimiento={p.movimiento} locatedAt={p.located_at} />
          </Inline>
          {/* Dirección: dato sensible (DEC-165 #5). Solo se pinta; no va a logs ni a errores. */}
          {p.direccion && (
            <p
              className="ui-text-body-xs"
              style={{ color: 'var(--ui-color-text-muted)', margin: 0 }}
            >
              {p.direccion}
            </p>
          )}
          <p className="ui-text-body-xs" style={{ color: 'var(--ui-color-text-muted)', margin: 0 }}>
            {`Velocidad: ${textoVelocidad(p.velocidad)} · Rumbo: ${textoRumbo(p.rumbo)}`}
          </p>
          {ultimaConocida && (
            <Badge variant="warning" appearance="soft" size="sm">
              {ETIQUETA_ULTIMA_CONOCIDA}
            </Badge>
          )}
        </li>
      ))}
    </Stack>
  );
}

/**
 * Estado de la unidad junto a su hora (DEC-165). `estacionado` no es una falla: va neutro,
 * sin advertencia. `sin_senal` lleva advertencia con icono y texto, no solo color. Sin
 * `movimiento` no se muestra nada. No construye alertas: eso es la condición `SIN_SENAL`.
 */
function EstadoMovimiento({
  movimiento,
  locatedAt,
}: {
  movimiento: MovimientoEscolta | null | undefined;
  locatedAt: string;
}) {
  const texto = textoMovimiento(movimiento, locatedAt);
  if (!texto) return null;
  if (movimiento === 'sin_senal') {
    return (
      <Badge variant="warning" appearance="solid" size="sm">
        <Inline as="span" gap={1} align="center" wrap={false}>
          <AlertTriangle size={12} aria-hidden="true" />
          {texto}
        </Inline>
      </Badge>
    );
  }
  return (
    <Badge variant="neutral" appearance="soft" size="sm">
      {texto}
    </Badge>
  );
}

/** Hora y antigüedad; pasadas 24 h `formatearRelativo` ya da la fecha, y no se repite. */
function textoHoraPosicion(iso: string, ahora: Date): string {
  const relativo = formatearRelativo(iso, ahora);
  return relativo.startsWith('hace')
    ? `${formatearFechaHora(iso)} (${relativo})`
    : formatearFechaHora(iso);
}
