import { useState } from 'react';
import { Alert, Button, Form, FormActions, FormField, Modal, Textarea } from '@ai27-tech/ui';
import { esNotaValida, LONGITUD_MAXIMA_NOTA, normalizarNota } from './nota';

interface DialogoResolucionProps {
  enviando: boolean;
  /** Mensaje de la última tentativa fallida. El texto escrito se conserva. */
  error: string | null;
  onCancelar: () => void;
  onConfirmar: (nota: string) => Promise<boolean>;
}

/**
 * Nota obligatoria para resolver. La confirmación queda deshabilitada mientras la nota
 * sea inválida. Si el envío falla, el texto se conserva para reintentar. El padre lo monta
 * solo mientras está abierto, así que el texto se descarta al cerrar.
 */
export function DialogoResolucion({
  enviando,
  error,
  onCancelar,
  onConfirmar,
}: DialogoResolucionProps) {
  const [texto, setTexto] = useState('');
  const valida = esNotaValida(texto);

  return (
    <Modal open onClose={onCancelar} title="Resolver emergencia">
      <Form
        onSubmit={(evento) => {
          evento.preventDefault();
          if (valida && !enviando) void onConfirmar(normalizarNota(texto));
        }}
      >
        <FormField
          label="Nota de resolución"
          htmlFor="nota-resolucion"
          required
          helpText={`${texto.length} / ${LONGITUD_MAXIMA_NOTA}`}
        >
          <Textarea
            id="nota-resolucion"
            rows={5}
            value={texto}
            maxLength={LONGITUD_MAXIMA_NOTA}
            onChange={(evento) => setTexto(evento.target.value)}
            invalid={texto.length > 0 && !valida}
          />
        </FormField>
        {error && <Alert variant="danger">{error}</Alert>}
        <FormActions align="end">
          <Button variant="outline" onClick={onCancelar} disabled={enviando}>
            Cancelar
          </Button>
          <Button type="submit" variant="success" disabled={!valida || enviando}>
            {enviando ? 'Resolviendo...' : 'Resolver'}
          </Button>
        </FormActions>
      </Form>
    </Modal>
  );
}
