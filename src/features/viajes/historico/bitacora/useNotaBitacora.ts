import { useState } from 'react';

import type { Avisar, AvisarFallo, HistoricoVm } from '../tiposSeccion';

/** Modal y envío de «Nueva nota» de la bitácora. */
export function useNotaBitacora(h: HistoricoVm, avisar: Avisar, avisarFallo: AvisarFallo) {
  const [notaAbierta, setNotaAbierta] = useState(false);

  // Al confirmar, el modal se cierra. Ante un error se queda abierto para corregir.
  const registrarNota = async (texto: string) => {
    try {
      await h.registrarNota({ texto });
      setNotaAbierta(false);
      avisar('Nota registrada en la bitácora.', 'success');
    } catch (error) {
      avisarFallo(error, 'No se pudo registrar la nota.');
    }
  };

  return { notaAbierta, setNotaAbierta, registrarNota };
}
