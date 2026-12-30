import { Toast, ToastContainer } from '@ai27-tech/ui';
import type { AvisoItem } from './useAvisosDashboard';

/** Pinta los avisos del dashboard arriba a la derecha. */
export function ToastsDashboard({
  avisos,
  onCerrar,
}: {
  readonly avisos: readonly AvisoItem[];
  readonly onCerrar: (id: string) => void;
}) {
  return (
    <ToastContainer position="top-right">
      {avisos.map((aviso) => (
        <Toast
          key={aviso.id}
          variant={aviso.tipo === 'success' ? 'success' : 'error'}
          title={aviso.mensaje}
          onClose={() => onCerrar(aviso.id)}
        />
      ))}
    </ToastContainer>
  );
}
