/*
 * Sección «Escolta (opcional)» de crear viaje: resumen de las unidades elegidas y un modal con
 * el roster para elegirlas. La selección vive en la pantalla y se aplica directo al marcar.
 */

import { useState } from 'react';

import { Button, FormSection, Inline, Modal, Stack } from '@ai27-tech/ui';

import { RosterUnidades, type RosterUnidadesProps } from './RosterUnidades';
import { custodiosLegibles, vehiculoLegible } from '../unidadLegible';

const TEXTO_TENUE = 'var(--ui-color-text-muted)';

export interface SeccionEscoltaProps extends Omit<RosterUnidadesProps, 'enviando'> {
  readonly deshabilitado: boolean;
}

export function SeccionEscolta({ deshabilitado, ...roster }: SeccionEscoltaProps) {
  const [abierto, setAbierto] = useState(false);
  const elegidas = roster.unidades.filter((unidad) => roster.seleccionadas.has(unidad.id));
  const cerrar = () => setAbierto(false);

  return (
    <FormSection
      title="Escolta (opcional)"
      description="Asigna desde ahora unidades completas de la escolta."
    >
      <Stack gap={3}>
        {elegidas.length === 0 ? (
          <p className="ui-text-body-sm" style={{ color: TEXTO_TENUE, margin: 0 }}>
            Sin unidades seleccionadas
          </p>
        ) : (
          <Stack as="ul" gap={1} aria-label="Unidades seleccionadas" style={{ margin: 0 }}>
            {elegidas.map((unidad) => (
              <li key={unidad.id} className="ui-text-body-sm">
                <strong>{vehiculoLegible(unidad)}</strong>
                <span style={{ color: TEXTO_TENUE }}> · {custodiosLegibles(unidad)}</span>
              </li>
            ))}
          </Stack>
        )}
        <Inline>
          <Button
            variant="secondary"
            type="button"
            disabled={deshabilitado}
            onClick={() => setAbierto(true)}
          >
            {elegidas.length === 0 ? 'Seleccionar unidades' : 'Cambiar selección'}
          </Button>
        </Inline>
      </Stack>

      <Modal
        open={abierto}
        onClose={cerrar}
        title="Seleccionar unidades"
        size="lg"
        footer={
          <Inline justify="end">
            <Button variant="primary" type="button" onClick={cerrar}>
              Listo
            </Button>
          </Inline>
        }
      >
        <Stack gap={3}>
          <p className="ui-text-body-sm" style={{ color: TEXTO_TENUE, margin: 0 }}>
            Selecciona unidades completas. La aptitud es informativa y no bloquea por sí sola.
          </p>
          <RosterUnidades {...roster} enviando={deshabilitado} />
        </Stack>
      </Modal>
    </FormSection>
  );
}
