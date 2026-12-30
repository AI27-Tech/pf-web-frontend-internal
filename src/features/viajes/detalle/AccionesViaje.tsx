import { Button, Card, CardBody, CardHeader, Divider, Stack } from '@ai27-tech/ui';
import { ModalDescartable } from '@/components/formularios/ModalDescartable';
import type { CondicionAbierta } from '@/lib/contracts/viajeDetalle';
import { EstadoViaje } from '@/lib/contracts/viajeDetalle';
import { accionesPermitidas } from './accionesTransicion';
import { CausaForm } from './causaForm';
import { requiereCausa } from './causaTransicion';
import { bloqueoDeCierre, tipoDeCierre } from './cierreViaje';
import { nombreEstado, siguientePaso } from './seguimiento';
import type { UsoTransicionViaje } from './useTransicionViaje';

export interface AccionesViajeProps {
  readonly estado: string;
  readonly condiciones: readonly CondicionAbierta[];
  readonly rol: string | null | undefined;
  /** Transiciones que la máquina de estados permite desde el estado actual. */
  readonly acciones: EstadoViaje[];
  readonly transicion: UsoTransicionViaje;
}

/**
 * Acciones del viaje: la principal avanza, las demás pasan al estado indicado y las que
 * piden causa van aparte. CERRADO tiene un flujo dedicado con motivo obligatorio (E8-T14).
 */
export function AccionesViaje({
  estado,
  condiciones,
  rol,
  acciones,
  transicion,
}: AccionesViajeProps) {
  // Estado y rol: la máquina de estados fija las aristas y la política, las que ejerce el rol (M4).
  const accionesVisibles = accionesPermitidas(acciones, rol);
  const siguienteEstado = siguientePaso(estado);
  const accionPrincipal: EstadoViaje | undefined =
    accionesVisibles.find((a) => a === siguienteEstado) ??
    accionesVisibles.find((a) => !requiereCausa(a));
  const secundarias = accionesVisibles.filter((a) => a !== accionPrincipal && !requiereCausa(a));
  const destructivas = accionesVisibles.filter((a) => requiereCausa(a));
  const tipoCierre = tipoDeCierre(estado as EstadoViaje);
  const bloqueoCierre = tipoCierre ? bloqueoDeCierre(estado as EstadoViaje, condiciones) : null;
  const motivoBloqueo = (a: EstadoViaje): string | null => {
    if (a === EstadoViaje.Cerrado && bloqueoCierre) return bloqueoCierre;
    return null;
  };

  return (
    <>
      {accionesVisibles.length > 0 && (
        <Card>
          <CardHeader>
            <p className="ui-text-body-sm" style={{ color: 'var(--ui-color-text)', margin: 0 }}>
              Acciones
            </p>
          </CardHeader>
          <CardBody>
            <Stack gap={3}>
              {accionPrincipal && (
                <BotonAccion
                  etiqueta={etiquetaAccion(accionPrincipal, true)}
                  variante="primary"
                  motivo={motivoBloqueo(accionPrincipal)}
                  onClick={() => void transicion.accionar(accionPrincipal)}
                />
              )}
              {secundarias.map((accion) => (
                <BotonAccion
                  key={accion}
                  etiqueta={etiquetaAccion(accion, false)}
                  variante="secondary"
                  motivo={motivoBloqueo(accion)}
                  onClick={() => void transicion.accionar(accion)}
                />
              ))}
              {destructivas.length > 0 && (
                <>
                  <Divider />
                  {destructivas.map((accion) => (
                    <BotonAccion
                      key={accion}
                      etiqueta={etiquetaAccion(accion, false)}
                      variante="danger"
                      motivo={motivoBloqueo(accion)}
                      onClick={() => void transicion.accionar(accion)}
                    />
                  ))}
                </>
              )}
            </Stack>
          </CardBody>
        </Card>
      )}

      {/* Modal de causa para transiciones que la requieren (Req 2.5) */}
      <ModalDescartable
        open={transicion.causaPendiente !== null}
        onClose={transicion.cancelarCausa}
        title="Confirmar transición"
      >
        {transicion.causaPendiente && (
          <CausaForm
            destino={transicion.causaPendiente}
            onConfirm={transicion.confirmarCausa}
            onCancel={transicion.cancelarCausa}
          />
        )}
      </ModalDescartable>
    </>
  );
}

/** Etiqueta de una transición: la principal avanza, las demás pasan al estado indicado. */
function etiquetaAccion(accion: EstadoViaje, principal: boolean): string {
  if (accion === EstadoViaje.Asignado) return 'Asignar escolta';
  if (accion === EstadoViaje.Cerrado) return 'Cerrar servicio';
  return principal ? `Avanzar a: ${nombreEstado(accion)}` : `Pasar a: ${nombreEstado(accion)}`;
}

/** Botón de una transición, con el motivo de bloqueo debajo cuando no se puede ejecutar. */
function BotonAccion({
  etiqueta,
  variante,
  motivo,
  onClick,
}: {
  readonly etiqueta: string;
  readonly variante: 'primary' | 'secondary' | 'danger';
  readonly motivo: string | null;
  readonly onClick: () => void;
}) {
  return (
    <div>
      <Button
        variant={variante}
        onClick={onClick}
        disabled={motivo !== null}
        style={{ width: '100%' }}
      >
        {etiqueta}
      </Button>
      {motivo && (
        <p
          className="ui-text-body-xs"
          style={{ color: 'var(--ui-color-text-muted)', margin: 'var(--ui-space-1) 0 0' }}
        >
          {motivo}
        </p>
      )}
    </div>
  );
}
