import { Button, Card, CardBody, CardFooter } from '@ai27-tech/ui';
import { ModalDescartable } from '@/components/formularios/ModalDescartable';
import { FechaHoraForm } from './fechaHoraForm';
import type { UsoFechaHoraViaje } from './useFechaHoraViaje';

export interface FechaHoraViajeProps {
  readonly fechaHora: UsoFechaHoraViaje;
  readonly fechaHoraActual: string | null | undefined;
  /** JO y ADM, mientras el viaje no sea terminal (M4). */
  readonly puedeCorregir: boolean;
}

/** Aviso, botón y modal para completar o corregir la fecha y hora del servicio. */
export function FechaHoraViaje({ fechaHora, fechaHoraActual, puedeCorregir }: FechaHoraViajeProps) {
  return (
    <>
      {puedeCorregir && (
        <Card variant="outlined">
          <CardBody>
            <p className="ui-text-body-sm" style={{ color: 'var(--ui-color-text)', margin: 0 }}>
              {fechaHoraActual
                ? 'Puedes corregir la fecha y hora del servicio.'
                : 'Falta la fecha y hora del servicio.'}
            </p>
          </CardBody>
          <CardFooter>
            <Button variant="secondary" onClick={fechaHora.abrir}>
              {fechaHoraActual ? 'Corregir fecha y hora' : 'Completar fecha y hora'}
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* Modal de completar fecha/hora del servicio (E8-T9, Req 3.1) */}
      <ModalDescartable
        open={fechaHora.abierto}
        onClose={fechaHora.cerrar}
        title="Completar fecha y hora del servicio"
      >
        <FechaHoraForm
          fechaHoraActual={fechaHoraActual ?? undefined}
          onConfirm={fechaHora.confirmar}
          onCancel={fechaHora.cerrar}
        />
      </ModalDescartable>
    </>
  );
}
