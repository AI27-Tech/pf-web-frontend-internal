/*
 * Modal cuyo formulario pierde lo capturado al cerrarse (se desmonta). Si el formulario tiene
 * datos sin enviar, cerrar con la X, Esc, clic afuera o «Cancelar» pide confirmar antes.
 * La confirmación va dentro del mismo modal: el formulario sigue montado y no se apilan dos modales.
 *
 * Hay dos fuentes de «datos sin enviar»:
 * - El formulario lo declara con `useDescartable` (su propio estado).
 * - El modal compara los `<input>` y `<textarea>` del DOM contra su valor al abrir. Cubre lo que el
 *   formulario no ve: `DateTimeInput` solo emite cuando fecha y hora están completas, así que
 *   escribir solo la fecha no cambia el estado del formulario.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from 'react';
import { useCapturaPendiente } from '@/lib/capturaPendiente';
import { Alert, Button, Inline, Modal, Stack } from '@ai27-tech/ui';
import { DescartableContext, type DescartableValor } from './descartable';

type ModalDescartableProps = ComponentProps<typeof Modal>;

const leerEntradas = (raiz: HTMLElement | null): string =>
  Array.from(
    raiz?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea') ?? [],
  )
    .map((entrada) => entrada.value)
    .join('\u0000');

export function ModalDescartable({ onClose, open, children, ...resto }: ModalDescartableProps) {
  const [sucio, setSucio] = useState(false);
  const [entradasSucias, setEntradasSucias] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const cuerpo = useRef<HTMLDivElement>(null);
  const entradasIniciales = useRef<string | null>(null);

  // Al abrir o cerrar se descarta lo pendiente de la vez anterior (ajuste durante el render).
  const [abiertoPrevio, setAbiertoPrevio] = useState(open);
  if (open !== abiertoPrevio) {
    setAbiertoPrevio(open);
    setConfirmando(false);
    setEntradasSucias(false);
  }

  // Foto de las entradas al abrir y, mientras está abierto, revisión después de cada evento del
  // usuario (con setTimeout, para leer el valor ya aplicado). Escucha el DOM nativo: el
  // contenedor no es un elemento interactivo.
  useEffect(() => {
    const raiz = cuerpo.current;
    if (!open || raiz === null) {
      entradasIniciales.current = null;
      return;
    }
    entradasIniciales.current = leerEntradas(raiz);
    const revisar = () => {
      setTimeout(() => {
        // Un evento tardío tras cerrar (el DOM ya salió) no debe marcar nada.
        if (!raiz.isConnected || entradasIniciales.current === null) return;
        setEntradasSucias(leerEntradas(raiz) !== entradasIniciales.current);
      }, 0);
    };
    const eventos = ['input', 'click', 'keyup', 'focusout'] as const;
    for (const evento of eventos) raiz.addEventListener(evento, revisar);
    return () => {
      for (const evento of eventos) raiz.removeEventListener(evento, revisar);
      entradasIniciales.current = null;
    };
  }, [open]);
  const hayDatos = sucio || entradasSucias;
  // También cuenta al salir de la pantalla (GuardaCaptura) si solo hay entradas a medias.
  useCapturaPendiente(open && entradasSucias);

  const cerrar = useCallback(() => {
    setConfirmando(false);
    onClose();
  }, [onClose]);

  const pedirCierre = useCallback(() => {
    if (hayDatos) setConfirmando(true);
    else cerrar();
  }, [hayDatos, cerrar]);

  const valor = useMemo<DescartableValor>(
    () => ({ marcarSucio: setSucio, pedirCierre }),
    [pedirCierre],
  );

  return (
    <Modal {...resto} open={open} onClose={pedirCierre}>
      {confirmando && (
        // Separación entre el aviso y el formulario que queda debajo.
        <div style={{ marginBottom: 'var(--ui-space-4)' }}>
          <Alert variant="warning">
            <Stack gap={3}>
              <p style={{ margin: 0 }}>Tienes información sin enviar. Si cierras, se perderá.</p>
              <Inline gap={2} justify="end">
                <Button variant="ghost" type="button" onClick={() => setConfirmando(false)}>
                  Seguir editando
                </Button>
                <Button variant="danger" type="button" onClick={cerrar}>
                  Descartar y cerrar
                </Button>
              </Inline>
            </Stack>
          </Alert>
        </div>
      )}
      <div ref={cuerpo} style={{ display: 'contents' }}>
        <DescartableContext.Provider value={valor}>{children}</DescartableContext.Provider>
      </div>
    </Modal>
  );
}
