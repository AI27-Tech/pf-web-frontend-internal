/*
 * Estado de la sección «Servicio y escolta» de crear viaje.
 *
 * BRECHA CONTRACTUAL — escolta: el tipo de escolta y la sobreescolta solo se capturan y
 * se muestran en la vista previa; `CrearViajeEntrada` aún no los acepta (ver la cabecera
 * de `CrearViaje.tsx`).
 */

import { useState } from 'react';

import { OPCIONES_TIPO_SERVICIO, type TipoServicio } from './tipoServicio';

/** Tipo de vehículo de la escolta. Coincide con `tipo` de la unidad del roster (ADR 31). */
export type TipoEscolta = 'patrulla' | 'moto';

export const OPCIONES_ESCOLTA: readonly { readonly value: TipoEscolta; readonly label: string }[] =
  [
    { value: 'patrulla', label: 'Patrulla' },
    { value: 'moto', label: 'Moto' },
  ];

/** Valor del `Select` → tipo de servicio, o '' si no se eligió ninguno. */
export function aTipoServicio(valor: string | number): TipoServicio | '' {
  return OPCIONES_TIPO_SERVICIO.find((opcion) => opcion.value === valor)?.value ?? '';
}

/** Valor del `Select` → tipo de escolta, o '' si no se eligió ninguno. */
export function aTipoEscolta(valor: string | number): TipoEscolta | '' {
  return OPCIONES_ESCOLTA.find((opcion) => opcion.value === valor)?.value ?? '';
}

function etiquetaEscolta(tipo: TipoEscolta | ''): string {
  return OPCIONES_ESCOLTA.find((opcion) => opcion.value === tipo)?.label ?? '';
}

export interface ServicioEscolta {
  readonly tipoServicio: TipoServicio | '';
  readonly setTipoServicio: (tipo: TipoServicio | '') => void;
  readonly tipoEscolta: TipoEscolta | '';
  readonly setTipoEscolta: (tipo: TipoEscolta | '') => void;
  readonly conSobreescolta: boolean;
  /** Apagar el interruptor descarta el tipo de sobreescolta elegido. */
  readonly alternarSobreescolta: (activo: boolean) => void;
  readonly tipoSobreescolta: TipoEscolta | '';
  readonly setTipoSobreescolta: (tipo: TipoEscolta | '') => void;
  /** El tipo de escolta es obligatorio, y el de sobreescolta si el interruptor está activo. */
  readonly completo: boolean;
  /** Textos para la vista previa. */
  readonly etiquetas: {
    readonly tipoServicio: string;
    readonly tipoEscolta: string;
    readonly sobreescolta: string;
  };
}

export function useServicioEscolta(): ServicioEscolta {
  const [tipoServicio, setTipoServicio] = useState<TipoServicio | ''>('');
  const [tipoEscolta, setTipoEscolta] = useState<TipoEscolta | ''>('');
  const [conSobreescolta, setConSobreescolta] = useState(false);
  const [tipoSobreescolta, setTipoSobreescolta] = useState<TipoEscolta | ''>('');

  const alternarSobreescolta = (activo: boolean) => {
    setConSobreescolta(activo);
    if (!activo) setTipoSobreescolta('');
  };

  return {
    tipoServicio,
    setTipoServicio,
    tipoEscolta,
    setTipoEscolta,
    conSobreescolta,
    alternarSobreescolta,
    tipoSobreescolta,
    setTipoSobreescolta,
    completo: tipoEscolta !== '' && (!conSobreescolta || tipoSobreescolta !== ''),
    etiquetas: {
      tipoServicio:
        OPCIONES_TIPO_SERVICIO.find((opcion) => opcion.value === tipoServicio)?.label ?? '',
      tipoEscolta: etiquetaEscolta(tipoEscolta),
      sobreescolta: conSobreescolta ? etiquetaEscolta(tipoSobreescolta) : 'No',
    },
  };
}
