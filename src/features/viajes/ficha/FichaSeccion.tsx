/*
 * Ficha confirmada y su edición en un modal. El borrador vive en `useBorradorFicha`, fuera
 * del modal. Quien la monta usa una clave por viaje para reiniciar el borrador al cambiar
 * de viaje.
 */

import { useState } from 'react';

import { Button, Card, CardHeader, Inline, Modal } from '@ai27-tech/ui';

import { ContenedorAvisos, useAvisos } from '@/lib/avisos';
import { useCapturaPendiente } from '@/lib/capturaPendiente';

import { EstadoFichaVacia, FichaConfirmada } from './FichaConfirmada';
import { FichaEditor } from './FichaEditor';
import { useBorradorFicha } from './useBorradorFicha';
import type { FichaTecnicaHook } from './useFichaTecnica';

const MENSAJE_GUARDAR_SIN_PERMISO = 'No tienes permiso para guardar la ficha técnica.';

export interface FichaSeccionProps {
  readonly viajeId: string;
  readonly f: FichaTecnicaHook;
  readonly puedeEditar: boolean;
}

export function FichaSeccion({ viajeId, f, puedeEditar }: FichaSeccionProps) {
  const [editando, setEditando] = useState(false);
  const { datos, cambiarDatos, hayCambios, descartar } = useBorradorFicha(f.ficha);
  useCapturaPendiente(hayCambios);
  const { avisos, avisar, cerrar: cerrarAviso } = useAvisos();

  return (
    <>
      <Card>
        <CardHeader>
          <Inline gap={2} justify="between" align="center" wrap={false}>
            <p className="ui-text-body-sm" style={{ margin: 0, color: 'var(--ui-color-text)' }}>
              Ficha técnica confirmada
            </p>
            {f.ficha && puedeEditar && (
              <Button variant="primary" type="button" onClick={() => setEditando(true)}>
                Editar ficha
              </Button>
            )}
          </Inline>
        </CardHeader>
        {f.ficha ? (
          <FichaConfirmada ficha={f.ficha} gps={f.gps} />
        ) : (
          <EstadoFichaVacia onCapturar={puedeEditar ? () => setEditando(true) : undefined} />
        )}
      </Card>

      {puedeEditar && (
        <Modal
          open={editando}
          onClose={() => setEditando(false)}
          title="Editar ficha técnica"
          size="lg"
        >
          <FichaEditor
            viajeId={viajeId}
            datos={datos}
            setDatos={cambiarDatos}
            gps={f.gps}
            cargandoGps={f.cargandoGps}
            errorGps={f.errorGps}
            reintentarGps={f.reintentarGps}
            guardar={f.guardar}
            guardando={f.guardando}
            onGuardado={() => {
              descartar();
              setEditando(false);
              avisar('Ficha técnica guardada.', 'success');
            }}
            onSinPermiso={() => avisar(MENSAJE_GUARDAR_SIN_PERMISO, 'error')}
          />
        </Modal>
      )}

      <ContenedorAvisos avisos={avisos} onCerrar={cerrarAviso} />
    </>
  );
}
