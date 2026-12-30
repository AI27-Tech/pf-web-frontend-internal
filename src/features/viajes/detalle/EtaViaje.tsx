import { Button, Card, CardBody, CardFooter, CardHeader } from '@ai27-tech/ui';
import { ModalDescartable } from '@/components/formularios/ModalDescartable';
import { EtaForm } from './etaForm';
import type { UsoEtaViaje } from './useEtaViaje';

export interface EtaViajeProps {
  readonly eta: UsoEtaViaje;
  readonly etaActual: string | null | undefined;
  /** Req 4.1: solo si el viaje NO es terminal y el rol puede fijarlo (M4). */
  readonly puedeFijar: boolean;
}

/** Tarjeta y modal para fijar el ETA manual. */
export function EtaViaje({ eta, etaActual, puedeFijar }: EtaViajeProps) {
  return (
    <>
      {puedeFijar && (
        <Card>
          <CardHeader>
            <p className="ui-text-body-sm" style={{ color: 'var(--ui-color-text)', margin: 0 }}>
              Fijar ETA manual
            </p>
          </CardHeader>
          <CardBody>
            <p
              className="ui-text-body-xs"
              style={{ color: 'var(--ui-color-text-muted)', margin: 0 }}
            >
              Ingresa una hora estimada de llegada. Este valor es indicativo, no en vivo.
            </p>
          </CardBody>
          <CardFooter>
            <Button variant="secondary" onClick={eta.abrir}>
              Editar ETA
            </Button>
          </CardFooter>
        </Card>
      )}

      <ModalDescartable open={eta.abierto} onClose={eta.cerrar} title="Fijar ETA manual">
        <EtaForm
          etaActual={etaActual ?? undefined}
          onConfirm={eta.confirmar}
          onCancel={eta.cerrar}
        />
      </ModalDescartable>
    </>
  );
}
