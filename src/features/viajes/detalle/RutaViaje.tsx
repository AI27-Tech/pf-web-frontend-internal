import { Card, CardBody, CardHeader, Stack } from '@ai27-tech/ui';
import type { ViajeInterno } from '@/lib/contracts/viajeDetalle';

export interface RutaViajeProps {
  readonly origen: string;
  readonly destinos: ViajeInterno['destinos'];
  readonly estado: string;
}

/**
 * Fase del bucle multi-parada derivada del estado canónico del viaje (Req 5.1).
 *
 * BRECHA CONOCIDA: el contrato de `destinos` ({nombre, numero_envio}) NO trae
 * estado por parada, así que no es posible marcar cuál parada específica arribó
 * o descargó sin inventar dato (requirements.md, brecha #4). Lo que sí se deriva
 * honestamente del `estado` canónico es la FASE del bucle en curso. Si el `bff`
 * publica estado por parada, esta vista se enriquece sin reescribir la capa.
 */
function faseDelBucle(estado: string): string | null {
  switch (estado) {
    case 'EN_TRANSITO':
      return 'En tránsito hacia la siguiente parada';
    case 'EN_DESTINO':
      return 'Arribó a una parada (pendiente de descarga)';
    case 'EN_DESCARGA':
      return 'Descargando en la parada actual';
    default:
      return null;
  }
}

/** Origen y paradas del viaje, con la fase del bucle cuando hay más de una parada. */
export function RutaViaje({ origen, destinos, estado }: RutaViajeProps) {
  return (
    <Card>
      <CardHeader>
        <p className="ui-text-body-sm" style={{ color: 'var(--ui-color-text)', margin: 0 }}>
          Ruta
        </p>
      </CardHeader>
      <CardBody>
        <Stack gap={3}>
          <div>
            <p
              className="ui-text-body-xs"
              style={{ color: 'var(--ui-color-text-muted)', margin: 0 }}
            >
              Origen
            </p>
            <p className="ui-text-body-sm" style={{ color: 'var(--ui-color-text)', margin: 0 }}>
              {origen}
            </p>
          </div>
          {destinos.map((destino, indice) => (
            <div key={destino.numero_envio ?? `parada-${indice}`}>
              <p
                className="ui-text-body-xs"
                style={{ color: 'var(--ui-color-text-muted)', margin: 0 }}
              >
                Parada {indice + 1}
              </p>
              <p className="ui-text-body-sm" style={{ color: 'var(--ui-color-text)', margin: 0 }}>
                {destino.nombre}
              </p>
              {destino.numero_envio && (
                <p
                  className="ui-text-body-xs"
                  style={{ color: 'var(--ui-color-text-muted)', margin: 0 }}
                >
                  Envío: {destino.numero_envio}
                </p>
              )}
            </div>
          ))}
        </Stack>
        {destinos.length > 1 && faseDelBucle(estado) && (
          <p
            className="ui-text-body-xs"
            style={{
              color: 'var(--ui-color-text)',
              margin: 'var(--ui-space-2) 0 0 0',
              fontStyle: 'italic',
            }}
          >
            {faseDelBucle(estado)}
          </p>
        )}
      </CardBody>
    </Card>
  );
}
