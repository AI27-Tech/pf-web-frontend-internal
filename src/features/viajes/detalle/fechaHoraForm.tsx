/*
 * Formulario de captura de la fecha/hora del servicio (E8-T9).
 *
 * Se monta dentro de un Modal desde DetalleViaje cuando la solicitud no tiene
 * `fecha_hora_servicio` y el Jefe Operativo debe completarla antes de aprobar
 * (E1-HU-003). La confirmación permanece deshabilitada mientras el campo esté
 * vacío.
 *
 * Solo componentes de @ai27-tech/ui; no crea componentes nuevos. Usa
 * `DateTimeInput`, igual que la captura de ETA (etaForm.tsx).
 */

import { useRef, useState } from 'react';

import { Button, DateTimeInput, Form, FormActions, FormField, Stack } from '@ai27-tech/ui';

import { useDescartable } from '@/components/formularios/descartable';
import { aHoraDeParedPanel, desdeHoraDeParedPanel } from '@/lib/fechas';
import { mensajeLegible } from './mensajeError';

export interface FechaHoraFormProps {
  /** Fecha/hora actual (ISO 8601), si existe, para precargar el campo. */
  readonly fechaHoraActual?: string | undefined;
  /** Callback al confirmar: recibe la hora de pared del panel `YYYY-MM-DDTHH:mm`. Retorna una Promise. */
  readonly onConfirm: (fecha_hora_servicio: string) => Promise<void>;
  /** Callback al cancelar; cierra el modal sin completar. */
  readonly onCancel: () => void;
}

/**
 * Captura de la fecha/hora del servicio.
 *
 * Comportamiento:
 * - La fecha/hora es obligatoria: confirmar se deshabilita si el campo está vacío.
 * - Debe ser posterior al momento de guardar; el servidor responde 400 si no (DEC-152 #14).
 * - Deshabilita los botones durante el envío.
 * - Propaga el error de la mutación al campo.
 */
export function FechaHoraForm({ fechaHoraActual, onConfirm, onCancel }: FechaHoraFormProps) {
  // El control trabaja con hora de pared del panel (DEC-156 #6); el contrato entrega el instante en UTC.
  const [valor, setValor] = useState(() => aHoraDeParedPanel(fechaHoraActual));
  // Cambiar el valor precargado cuenta como captura sin enviar.
  const [valorInicial] = useState(valor);
  const cancelar = useDescartable(valor !== valorInicial, onCancel);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);
  const envioEnCurso = useRef(false);

  const campoVacio = valor.trim().length === 0;

  const handleConfirm = async () => {
    if (envioEnCurso.current) return;
    if (campoVacio) {
      setError('Por favor, ingresa una fecha y hora válida.');
      return;
    }
    // El contrato rechaza con 400 una fecha pasada o igual al momento de guardar (DEC-152 #14).
    // Se compara el instante real: la hora de pared se interpreta en la zona del panel.
    if (new Date(desdeHoraDeParedPanel(valor)).getTime() <= Date.now()) {
      setError('La fecha y hora del servicio deben ser posteriores a este momento.');
      return;
    }

    setError(null);
    envioEnCurso.current = true;
    setCargando(true);
    try {
      await onConfirm(valor);
    } catch (err) {
      setError(mensajeLegible(err, 'No se pudo guardar la fecha y hora. Por favor, reintenta.'));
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
      <FormField label="Fecha y hora del servicio" required error={error ?? undefined}>
        <DateTimeInput
          value={valor}
          onChange={(nuevo) => {
            setValor(nuevo);
            setError(null);
          }}
          disabled={cargando}
        />
      </FormField>

      {campoVacio && !cargando && (
        <p className="ui-text-body-xs" style={{ margin: 0, color: 'var(--ui-color-text-muted)' }}>
          Ingresa la fecha y la hora para continuar.
        </p>
      )}

      <FormActions align="end">
        <Button variant="secondary" onClick={cancelar} disabled={cargando} type="button">
          Cancelar
        </Button>
        <Button variant="primary" disabled={cargando || campoVacio} type="submit">
          {cargando ? 'Guardando...' : 'Guardar fecha y hora'}
        </Button>
      </FormActions>
    </Stack>
  );
}
