import { useRef, useState } from 'react';

import { Button, Form, FormField, Inline, Stack, Textarea } from '@ai27-tech/ui';

/** Formulario de resolución dentro del modal; resolución obligatoria (el contrato la exige). */
export function ResolucionForm({
  enviando,
  onConfirmar,
  onCancelar,
}: {
  readonly enviando: boolean;
  readonly onConfirmar: (resolucion: string) => Promise<void>;
  readonly onCancelar: () => void;
}) {
  const [resolucion, setResolucion] = useState('');
  const [error, setError] = useState<string | null>(null);
  const envioEnCurso = useRef(false);

  const confirmar = async () => {
    if (envioEnCurso.current) return;
    const limpio = resolucion.trim();
    if (limpio.length === 0) {
      setError('Describe cómo se resolvió la incidencia.');
      return;
    }
    setError(null);
    envioEnCurso.current = true;
    try {
      await onConfirmar(limpio);
    } finally {
      envioEnCurso.current = false;
    }
  };

  return (
    <Form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void confirmar();
      }}
    >
      <Stack gap={3}>
        <FormField label="Resolución" required error={error ?? undefined}>
          <Textarea
            value={resolucion}
            onChange={(event) => {
              setResolucion(event.target.value);
              if (error) setError(null);
            }}
            disabled={enviando}
            rows={3}
            placeholder="Describe la resolución de la incidencia"
          />
        </FormField>
        <Inline gap={2} justify="end" wrap={false}>
          <Button variant="secondary" type="button" onClick={onCancelar} disabled={enviando}>
            Cancelar
          </Button>
          <Button variant="primary" type="submit" loading={enviando} disabled={enviando}>
            Confirmar resolución
          </Button>
        </Inline>
      </Stack>
    </Form>
  );
}
