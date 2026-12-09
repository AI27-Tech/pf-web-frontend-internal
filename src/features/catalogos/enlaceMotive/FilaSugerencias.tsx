// BRECHA-UI: la librería no tiene RadioGroup (BRECHAS-UI #8); el grupo de radios se arma con `Radio`.
/*
 * Acción de cada fila de «Vehículos de Motive sin enlazar» (R7.3 a R7.6, D-5).
 *
 * - Sin sugerencias: «Elegir vehículo» con el selector del catálogo, sin tono de alerta.
 * - Una sugerencia: «Confirmar enlace» sobre el vehículo sugerido.
 * - Varias: radios sin preselección con económico y placas; hay que elegir una.
 *
 * Ninguna sugerencia se aplica sola (DEC-163 #5): enlazar siempre pasa por `onConfirmar`.
 */
import { useState } from 'react';
import { Button, Inline, Radio, Stack } from '@ai27-tech/ui';
import type { Vehiculo } from '@/lib/contracts/catalogos';
import type { EnlaceMotive, VehiculoMotiveSinEnlazar } from '@/lib/contracts/enlacesMotive';
import { SelectorVehiculoCatalogo } from './SelectorVehiculoCatalogo';

export interface FilaSugerenciasProps {
  readonly fila: VehiculoMotiveSinEnlazar;
  readonly vehiculos: readonly Vehiculo[] | undefined;
  readonly enlacesVigentes: readonly EnlaceMotive[] | undefined;
  readonly enviando: boolean;
  /** `vehiculo.id` del catálogo con el que se enlaza `fila.vehicle_id`. */
  readonly onConfirmar: (vehiculoId: string) => void;
}

export function FilaSugerencias({
  fila,
  vehiculos,
  enlacesVigentes,
  enviando,
  onConfirmar,
}: FilaSugerenciasProps) {
  const [eleccion, setEleccion] = useState('');
  const sugerencias = fila.sugerencias;
  const nombre = fila.number?.trim() || fila.vehicle_id;

  if (sugerencias.length === 0) {
    return (
      <Inline gap={2} align="center">
        <SelectorVehiculoCatalogo
          vehiculos={vehiculos}
          enlacesVigentes={enlacesVigentes}
          value={eleccion}
          onChange={setEleccion}
          disabled={enviando}
          etiqueta={`Elegir vehículo para ${nombre}`}
        />
        <Button
          size="sm"
          variant="outline"
          disabled={eleccion === '' || enviando}
          aria-label={`Enlazar ${nombre}`}
          onClick={() => onConfirmar(eleccion)}
        >
          Enlazar
        </Button>
      </Inline>
    );
  }

  if (sugerencias.length === 1) {
    const [unica] = sugerencias;
    return (
      <Inline gap={2} align="center">
        <span>
          {fila.number} ↔ {unica!.economico}
        </span>
        <Button
          size="sm"
          disabled={enviando}
          aria-label={`Confirmar enlace de ${nombre} con ${unica!.economico}`}
          onClick={() => onConfirmar(unica!.vehiculo_id)}
        >
          Confirmar enlace
        </Button>
      </Inline>
    );
  }

  return (
    <Stack gap={2}>
      <div role="radiogroup" aria-label={`Sugerencias para ${nombre}`}>
        <Stack gap={1}>
          {sugerencias.map((s) => {
            const placas = vehiculos?.find((v) => v.id === s.vehiculo_id)?.placas;
            return (
              <Radio
                key={s.vehiculo_id}
                name={`sugerencia-${fila.vehicle_id}`}
                value={s.vehiculo_id}
                checked={eleccion === s.vehiculo_id}
                disabled={enviando}
                onChange={() => setEleccion(s.vehiculo_id)}
                label={placas ? `${s.economico} · ${placas}` : s.economico}
              />
            );
          })}
        </Stack>
      </div>
      <Inline>
        <Button
          size="sm"
          disabled={eleccion === '' || enviando}
          aria-label={`Confirmar enlace de ${nombre}`}
          onClick={() => onConfirmar(eleccion)}
        >
          Confirmar enlace
        </Button>
      </Inline>
    </Stack>
  );
}
