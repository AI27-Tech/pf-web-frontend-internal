/*
 * Confirmación de cambiar o quitar un enlace de Motive (R5.2, R6.2, D-7).
 *
 * BRECHA-UI B-2: la librería aún no publica `ConfirmDialog`. Se compone con `Modal` y `Button`;
 * cuando exista, se sustituye el cuerpo sin cambiar las props de este componente.
 */
import { Button, Inline, Modal, Stack } from '@ai27-tech/ui';
import { CONFIRMACION_CAMBIAR, CONFIRMACION_QUITAR } from './mensajes';

export type AccionEnlace = 'cambiar' | 'quitar';

const TEXTOS: Record<AccionEnlace, { titulo: string; cuerpo: string; confirmar: string }> = {
  cambiar: {
    titulo: 'Cambiar vehículo de Motive',
    cuerpo: CONFIRMACION_CAMBIAR,
    confirmar: 'Cambiar enlace',
  },
  quitar: {
    titulo: 'Quitar enlace',
    cuerpo: CONFIRMACION_QUITAR,
    confirmar: 'Quitar enlace',
  },
};

export interface ConfirmarEnlaceDialogProps {
  /** `null` mantiene el diálogo cerrado. */
  readonly accion: AccionEnlace | null;
  /** Detalle de lo que se va a hacer, p. ej. el vehículo de Motive elegido. */
  readonly detalle?: string;
  readonly enviando?: boolean;
  readonly onConfirmar: () => void;
  readonly onCancelar: () => void;
}

export function ConfirmarEnlaceDialog({
  accion,
  detalle,
  enviando = false,
  onConfirmar,
  onCancelar,
}: ConfirmarEnlaceDialogProps) {
  const textos = accion ? TEXTOS[accion] : null;
  return (
    <Modal
      open={textos !== null}
      onClose={enviando ? () => undefined : onCancelar}
      title={textos?.titulo}
      size="sm"
      footer={
        <Inline gap={2} justify="end">
          <Button variant="outline" onClick={onCancelar} disabled={enviando}>
            Cancelar
          </Button>
          <Button
            variant={accion === 'quitar' ? 'danger' : 'primary'}
            onClick={onConfirmar}
            disabled={enviando}
          >
            {textos?.confirmar}
          </Button>
        </Inline>
      }
    >
      <Stack gap={2}>
        {detalle && <strong>{detalle}</strong>}
        <p>{textos?.cuerpo}</p>
      </Stack>
    </Modal>
  );
}
