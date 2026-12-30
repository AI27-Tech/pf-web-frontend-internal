import {} from '@ai27-tech/ui';
import { ModalDescartable } from '@/components/formularios/ModalDescartable';
import type { EstadoViaje } from '@/lib/contracts/viajeDetalle';
import { CierreForm } from './cierreForm';
import { tipoDeCierre } from './cierreViaje';
import type { UsoCierreViaje } from './useCierreViaje';

export interface CierreViajeModalProps {
  readonly cierre: UsoCierreViaje;
  readonly estado: string;
}

/** Modal de cierre del servicio (E8-T14). El botón que lo abre está en `AccionesViaje`. */
export function CierreViajeModal({ cierre, estado }: CierreViajeModalProps) {
  const tipoCierre = tipoDeCierre(estado as EstadoViaje);
  return (
    <ModalDescartable open={cierre.abierto} onClose={cierre.cerrar} title="Cerrar servicio">
      {tipoCierre && (
        <CierreForm tipo={tipoCierre} onConfirm={cierre.confirmar} onCancel={cierre.cerrar} />
      )}
    </ModalDescartable>
  );
}
