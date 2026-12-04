import { createContext, useContext } from 'react';
import type { DetalleEmergenciaReaccion, NotaEmergencia } from '@/lib/contracts/emergencias';

/** Datos del caso abierto. Los carga `EmergenciaShell` una vez y las secciones los leen. */
export interface CasoEmergenciaContextoValor {
  readonly detalle: DetalleEmergenciaReaccion;
  readonly notas: NotaEmergencia[];
  readonly hayMasNotas: boolean;
  readonly cargandoMasNotas: boolean;
  readonly onCargarMasNotas: () => void;
}

export const CasoEmergenciaContexto = createContext<CasoEmergenciaContextoValor | null>(null);

export function useCasoActual(): CasoEmergenciaContextoValor {
  const valor = useContext(CasoEmergenciaContexto);
  if (!valor) throw new Error('useCasoActual debe usarse dentro de EmergenciaShell');
  return valor;
}
