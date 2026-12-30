/* Ruta del viaje abierto (origen y paradas). */
import { Skeleton } from '@ai27-tech/ui';
import { useDetalleViaje } from '@/features/viajes/detalle/useDetalleViaje';

const tenue = { color: 'var(--ui-color-text-muted)', fontSize: '0.75rem' } as const;
const valor = { color: 'var(--ui-color-text)' } as const;

export function PanelRutaViaje({ viajeId }: { readonly viajeId: string }) {
  const { viaje, error } = useDetalleViaje(viajeId);

  if (error && !viaje) {
    return (
      <p className="ui-text-body-sm" style={{ margin: 0, color: 'var(--ui-color-text-muted)' }}>
        No se pudo cargar la ruta.
      </p>
    );
  }
  if (!viaje) {
    return (
      <div role="status" aria-label="Cargando la ruta del viaje">
        <Skeleton variant="text" width="3rem" height="0.75rem" />
        <div style={{ marginTop: 'var(--ui-space-2)' }}>
          <Skeleton variant="text" width="80%" height="0.875rem" />
        </div>
      </div>
    );
  }
  return (
    <div
      aria-label="Ruta"
      role="group"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--ui-space-2)' }}
    >
      <div>
        <div className="ui-text-body-xs" style={tenue}>
          Origen
        </div>
        <div className="ui-text-body-sm" style={valor}>
          {viaje.origen}
        </div>
      </div>
      {viaje.destinos.map((destino, indice) => (
        <div key={destino.numero_envio ?? `parada-${indice}`}>
          <div className="ui-text-body-xs" style={tenue}>
            Parada {indice + 1}
          </div>
          <div className="ui-text-body-sm" style={valor}>
            {destino.nombre}
          </div>
          {destino.numero_envio && (
            <div className="ui-text-body-xs" style={tenue}>
              Envío: {destino.numero_envio}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
