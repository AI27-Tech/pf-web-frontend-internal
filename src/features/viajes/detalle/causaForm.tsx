/*
 * Formulario de captura de causa para una transición que la requiere (E8-T8, Req 2.5).
 *
 * Se monta dentro de un Modal desde DetalleViaje cuando el destino de la
 * transición exige motivo (rechazos, cancelación; DEC-020 #2). La causa es
 * obligatoria: el botón de confirmar permanece deshabilitado mientras el campo
 * esté vacío.
 *
 * Solo componentes de @ai27-tech/ui; no crea componentes nuevos.
 */

import { useState } from 'react';

import { Button, Form, FormField, Inline, Stack, Textarea } from '@ai27-tech/ui';
import { useDescartable } from '@/components/formularios/descartable';

export interface CausaFormProps {
  /** Estado destino de la transición, para contextualizar el formulario. */
  readonly destino: string;
  /** Callback al confirmar: recibe la causa capturada. Retorna una Promise. */
  readonly onConfirm: (causa: string) => Promise<void>;
  /** Callback al cancelar; cierra el modal sin transicionar. */
  readonly onCancel: () => void;
}

/**
 * Captura de la causa (motivo) de una transición.
 *
 * Comportamiento:
 * - La causa es obligatoria: confirmar se deshabilita si el campo está vacío.
 * - Deshabilita los botones durante el envío.
 * - Propaga el error de la mutación al campo (p. ej. carrera 409).
 */
export function CausaForm({ destino, onConfirm, onCancel }: CausaFormProps) {
  const [causa, setCausa] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const causaVacia = causa.trim().length === 0;
  const cancelar = useDescartable(!causaVacia, onCancel);

  const handleConfirm = async () => {
    if (causaVacia) {
      setError('La causa es obligatoria para esta transición.');
      return;
    }

    try {
      setError(null);
      setCargando(true);
      await onConfirm(causa.trim());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo registrar la transición. Por favor, reintenta.',
      );
    } finally {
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
      <div>
        <FormField label={`Causa para transicionar a: ${destino}`} required>
          <Textarea
            value={causa}
            onChange={(e) => {
              setCausa(e.target.value);
              setError(null);
            }}
            placeholder="Describe el motivo de esta transición"
            rows={3}
            disabled={cargando}
          />
        </FormField>
        {error && (
          <p
            className="ui-text-body-xs"
            style={{ color: 'var(--ui-color-error)', marginTop: 'var(--ui-space-1)' }}
          >
            {error}
          </p>
        )}
      </div>

      <Inline gap={2} align="stretch" justify="end" wrap={false}>
        <Button variant="secondary" onClick={cancelar} disabled={cargando} type="button">
          Cancelar
        </Button>
        <Button
          variant="primary"
          onClick={handleConfirm}
          disabled={cargando || causaVacia}
          type="submit"
        >
          {cargando ? 'Registrando...' : 'Confirmar'}
        </Button>
      </Inline>
    </Stack>
  );
}
