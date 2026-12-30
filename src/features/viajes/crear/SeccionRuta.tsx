/* Sección «Ruta del viaje» del formulario de crear viaje. */

import {
  Card,
  CardBody,
  FormField,
  FormRow,
  FormSection,
  Input,
  SortableFieldList,
  Stack,
  Switch,
} from '@ai27-tech/ui';
import { MapPin } from 'lucide-react';

import type { ErroresCrearViaje } from './adaptadorCrearViaje';
import type { RutaViaje } from './useRutaViaje';

const ICONO_UBICACION = <MapPin aria-hidden="true" className="size-4" />;

export interface SeccionRutaProps {
  readonly ruta: RutaViaje;
  readonly errores: Pick<ErroresCrearViaje, 'origen' | 'destinos'>;
  /** Editar un campo quita su error de validación. */
  readonly onLimpiarError: (campo: 'origen' | 'destinos') => void;
  readonly deshabilitado: boolean;
}

export function SeccionRuta({ ruta, errores, onLimpiarError, deshabilitado }: SeccionRutaProps) {
  return (
    <FormSection
      title="Ruta del viaje"
      description="Origen, destinos intermedios (opcionales) y destino final."
    >
      <FormField label="Origen" required error={errores.origen}>
        <Input
          value={ruta.origen}
          onChange={(event) => {
            ruta.setOrigen(event.target.value);
            onLimpiarError('origen');
          }}
          disabled={deshabilitado}
          placeholder="Ciudad o sitio de origen"
          startAdornment={ICONO_UBICACION}
        />
      </FormField>
      {ruta.conParadas && (
        <Card variant="outlined" padding="md">
          <CardBody>
            <Stack gap={4}>
              <p
                className="ui-text-body-sm"
                style={{ color: 'var(--ui-color-text-muted)', margin: 0 }}
              >
                Agrega destinos intermedios entre el origen y el destino final.
              </p>
              <SortableFieldList
                items={ruta.paradas.map((parada, indice) => ({
                  id: parada.id,
                  label: `Destino ${indice + 1}`,
                }))}
                onReorder={(ordenados) => ruta.reordenarParadas(ordenados.map((item) => item.id))}
                slotLabel={(indice) => `Destino ${indice + 1}`}
                renderField={(item) => {
                  const parada = ruta.paradas.find((p) => p.id === item.id);
                  return (
                    <FormRow align="start">
                      <Input
                        value={parada?.nombre ?? ''}
                        onChange={(event) => {
                          ruta.actualizarParada(item.id, { nombre: event.target.value });
                          onLimpiarError('destinos');
                        }}
                        disabled={deshabilitado}
                        aria-label={item.label}
                        placeholder="Ciudad o sitio del destino"
                        startAdornment={ICONO_UBICACION}
                      />
                      <Input
                        value={parada?.numeroEnvio ?? ''}
                        onChange={(event) =>
                          ruta.actualizarParada(item.id, { numeroEnvio: event.target.value })
                        }
                        disabled={deshabilitado}
                        aria-label={`Número de envío del ${item.label.toLowerCase()} (opcional)`}
                        placeholder="Número de envío (opcional)"
                      />
                    </FormRow>
                  );
                }}
                onRemove={(item) => ruta.quitarParada(item.id)}
                onAdd={ruta.agregarParada}
                addLabel="Agregar otro destino"
                disabled={deshabilitado}
              />
            </Stack>
          </CardBody>
        </Card>
      )}
      <FormRow align="start">
        <FormField label="Destino final" required error={errores.destinos}>
          <Input
            value={ruta.destino}
            onChange={(event) => {
              ruta.setDestino(event.target.value);
              onLimpiarError('destinos');
            }}
            disabled={deshabilitado}
            placeholder="Ciudad o sitio del destino final"
            startAdornment={ICONO_UBICACION}
          />
        </FormField>
        <FormField label="Número de envío" showOptional>
          <Input
            value={ruta.numeroEnvioDestino}
            onChange={(event) => ruta.setNumeroEnvioDestino(event.target.value)}
            disabled={deshabilitado}
            placeholder="Número de envío del destino final"
          />
        </FormField>
      </FormRow>
      <Switch
        label="Seguimiento con múltiples destinos"
        checked={ruta.conParadas}
        disabled={deshabilitado}
        onChange={(event) => ruta.alternarParadas(event.target.checked)}
      />
    </FormSection>
  );
}
