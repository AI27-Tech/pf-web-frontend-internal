import { Toast, ToastContainer } from '@ai27-tech/ui';
import type { Aviso } from './useAvisos';

export interface ContenedorAvisosProps {
  readonly avisos: readonly Aviso[];
  readonly onCerrar: (id: string) => void;
}

/** Pinta los avisos de `useAvisos` arriba a la derecha. */
export function ContenedorAvisos({ avisos, onCerrar }: ContenedorAvisosProps) {
  return (
    <ToastContainer position="top-right">
      {avisos.map((aviso) => (
        <Toast
          key={aviso.id}
          variant={aviso.variante}
          title={aviso.mensaje}
          duration={aviso.duracionMs}
          onClose={() => onCerrar(aviso.id)}
        />
      ))}
    </ToastContainer>
  );
}
