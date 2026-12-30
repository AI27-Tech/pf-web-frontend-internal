import { Modal } from '@ai27-tech/ui';
import { AsignacionForm } from './asignacionForm';
import type { DetalleVm } from './tiposSeccion';
import type { UsoAsignacionViaje } from './useAsignacionViaje';

export interface AsignacionViajeProps {
  readonly abierta: boolean;
  readonly onCerrar: () => void;
  readonly d: DetalleVm;
  readonly asignacion: UsoAsignacionViaje;
  readonly clienteViajeId: string | null | undefined;
  readonly nombresCliente: ReadonlyMap<string, string>;
}

/** Modal de selección y asignación de la escolta (E8-T10). */
export function AsignacionViaje({
  abierta,
  onCerrar,
  d,
  asignacion,
  clienteViajeId,
  nombresCliente,
}: AsignacionViajeProps) {
  return (
    <Modal open={abierta} onClose={onCerrar} title="Asignar escolta" size="lg">
      <AsignacionForm
        unidades={d.unidades}
        cargando={d.cargandoUnidades}
        error={d.errorUnidades}
        enviando={d.asignandoEscolta}
        onConfirm={asignacion.confirmar}
        onCancel={onCerrar}
        onReintentar={d.reintentarUnidades}
        clienteViajeId={clienteViajeId}
        nombresCliente={nombresCliente}
      />
    </Modal>
  );
}
