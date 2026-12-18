/* Sección «Programación» del formulario de crear viaje. */

import { DateInput, FormField, FormRow, FormSection, TimePicker } from '@ai27-tech/ui';

import type { Programacion } from './useProgramacion';

export interface SeccionProgramacionProps {
  readonly programacion: Programacion;
  readonly deshabilitado: boolean;
}

export function SeccionProgramacion({ programacion, deshabilitado }: SeccionProgramacionProps) {
  return (
    <FormSection title="Programación" description="Cuándo inicia el servicio.">
      <FormRow columns={2}>
        <FormField label="Fecha del servicio" error={programacion.errorFecha} required>
          <DateInput
            value={programacion.fecha}
            onChange={programacion.setFecha}
            displayFormat="AAAA Mmm DD"
            disabled={deshabilitado}
          />
        </FormField>
        <FormField label="Hora del servicio" error={programacion.errorHora} required>
          <TimePicker
            value={programacion.hora}
            onChange={programacion.setHora}
            format="12h"
            disabled={deshabilitado}
          />
        </FormField>
      </FormRow>
    </FormSection>
  );
}
