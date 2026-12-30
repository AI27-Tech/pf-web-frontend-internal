/*
 * Formulario de captura de ETA estimado manual (E8-T8).
 *
 * Proporciona un campo de entrada (datetime ISO 8601) para fijar el ETA estimado
 * del viaje. Se monta dentro de un Modal desde DetalleViaje. La aportación del
 * operador se valida y se envía al BFF vía `onConfirm`.
 *
 * La marca "estimado, no en vivo" se muestra para aclarar que es una entrada manual,
 * no una derivación automática del GPS.
 */

import { useRef, useState } from 'react';

import { Button, DateTimeInput, Form, FormActions, FormField, Stack } from '@ai27-tech/ui';

import { useDescartable } from '@/components/formularios/descartable';
import { aHoraDeParedPanel } from '@/lib/fechas';
import { mensajeLegible } from './mensajeError';

export interface EtaFormProps {
  /** ETA actual (ISO 8601), si existe, para precargar el campo. */
  readonly etaActual?: string | undefined;
  /** Callback al confirmar: recibe la hora de pared del panel `YYYY-MM-DDTHH:mm`. Retorna una Promise. */
  readonly onConfirm: (eta_estimado: string) => Promise<void>;
  /** Callback al cancelar; cierra el modal. */
  readonly onCancel: () => void;
}

/**
 * Captura del ETA estimado manual para el viaje.
 *
 * Estructura:
 * - Campo de entrada de datetime (ISO 8601)
 * - Marca "estimado, no en vivo"
 * - Botones Guardar ETA/Cancelar
 *
 * Comportamiento:
 * - Valida que el campo esté completo antes de enviar
 * - Deshabilita botones durante carga
 * - Propaga error si la mutación falla (capturado por el padre)
 */
export function EtaForm({ etaActual, onConfirm, onCancel }: EtaFormProps) {
  // El control trabaja con hora de pared del panel (DEC-156 #6); el contrato entrega el instante en UTC.
  const [eta, setEta] = useState(() => aHoraDeParedPanel(etaActual));
  // Cambiar el valor precargado cuenta como captura sin enviar.
  const [etaInicial] = useState(eta);
  const cancelar = useDescartable(eta !== etaInicial, onCancel);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const envioEnCurso = useRef(false);

  const handleConfirm = async () => {
    if (envioEnCurso.current) return;
    // Validar que el campo esté completo
    if (!eta.trim()) {
      setError('Por favor, ingresa una fecha y hora válida.');
      return;
    }

    setError(null);
    envioEnCurso.current = true;
    setCargando(true);
    try {
      await onConfirm(eta);
    } catch (err) {
      // El error se captura y se muestra en el campo
      setError(mensajeLegible(err, 'No se pudo guardar el ETA. Por favor, reintenta.'));
    } finally {
      envioEnCurso.current = false;
      setCargando(false);
    }
  };

  return (
    <Stack
      as={Form}
      gap={3}
      onSubmit={(e) => {
        e.preventDefault();
        void handleConfirm();
      }}
    >
      {/* FormField enlaza el error al campo (aria-describedby) y lo anuncia (role="alert"). */}
      <FormField label="ETA estimado" required error={error ?? undefined}>
        <DateTimeInput
          value={eta}
          onChange={(valor) => {
            setEta(valor);
            setError(null);
          }}
          disabled={cargando}
        />
      </FormField>

      {/* Marca: "estimado, no en vivo" */}
      <p
        className="ui-text-body-xs"
        style={{ color: 'var(--ui-color-text-muted)', fontStyle: 'italic', margin: 0 }}
      >
        ℹ️ Valor estimado, no en vivo.
      </p>

      <FormActions align="end">
        <Button variant="secondary" onClick={cancelar} disabled={cargando} type="button">
          Cancelar
        </Button>
        <Button variant="primary" disabled={cargando} type="submit">
          {cargando ? 'Guardando ETA...' : 'Guardar ETA'}
        </Button>
      </FormActions>
    </Stack>
  );
}
