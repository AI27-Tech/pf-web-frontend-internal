/* Sección «Servicio y escolta» del formulario de crear viaje. */

import { FormField, FormSection, Select, Switch } from '@ai27-tech/ui';

import { OPCIONES_TIPO_SERVICIO } from './tipoServicio';
import {
  aTipoEscolta,
  aTipoServicio,
  OPCIONES_ESCOLTA,
  type ServicioEscolta,
} from './useServicioEscolta';

/** Marcador del `Select` sin elección. Lo pinta la librería como opción deshabilitada. */
const SIN_ELEGIR = 'Selecciona un tipo';

export interface SeccionServicioEscoltaProps {
  readonly servicio: ServicioEscolta;
  readonly deshabilitado: boolean;
}

export function SeccionServicioEscolta({ servicio, deshabilitado }: SeccionServicioEscoltaProps) {
  return (
    <FormSection
      title="Servicio y escolta"
      description="Tipo de servicio y tipo de vehículo de la escolta."
    >
      <FormField label="Tipo de servicio">
        <Select
          value={servicio.tipoServicio}
          placeholder={SIN_ELEGIR}
          onChange={(valor) => servicio.setTipoServicio(aTipoServicio(valor))}
          options={[...OPCIONES_TIPO_SERVICIO]}
          disabled={deshabilitado}
        />
      </FormField>
      <FormField label="Tipo de escolta" required>
        <Select
          value={servicio.tipoEscolta}
          placeholder={SIN_ELEGIR}
          onChange={(valor) => servicio.setTipoEscolta(aTipoEscolta(valor))}
          options={[...OPCIONES_ESCOLTA]}
          disabled={deshabilitado}
        />
      </FormField>
      <Switch
        label="Agregar sobreescolta"
        checked={servicio.conSobreescolta}
        disabled={deshabilitado}
        onChange={(event) => servicio.alternarSobreescolta(event.target.checked)}
      />
      {servicio.conSobreescolta && (
        <FormField label="Tipo de sobreescolta" required>
          <Select
            value={servicio.tipoSobreescolta}
            placeholder={SIN_ELEGIR}
            onChange={(valor) => servicio.setTipoSobreescolta(aTipoEscolta(valor))}
            options={[...OPCIONES_ESCOLTA]}
            disabled={deshabilitado}
          />
        </FormField>
      )}
    </FormSection>
  );
}
