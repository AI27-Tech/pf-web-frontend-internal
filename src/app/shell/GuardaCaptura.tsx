/*
 * Pide confirmar antes de salir de una pantalla con datos sin enviar: cambio de ruta
 * (useBlocker, con un modal propio) y cierre o recarga de la pestaña (beforeunload, cuyo
 * diálogo es del navegador y no se puede personalizar).
 * Va una sola vez en la raíz para que dos pantallas con captura no pidan dos confirmaciones.
 */
import { useBlocker } from '@tanstack/react-router';
import { Button, Inline, Modal } from '@ai27-tech/ui';
import { hayCapturaPendiente } from '@/lib/capturaPendiente';
import { tokenStore } from '@/lib/api/tokenStore';

// Sin sesión no se bloquea: el corte de sesión ya navega al login y ahí se avisa.
const debeProteger = (): boolean => hayCapturaPendiente() && tokenStore.cargar() !== null;

export function GuardaCaptura() {
  const bloqueo = useBlocker({
    // Cambiar solo los parámetros de búsqueda de la misma pantalla no pierde la captura.
    shouldBlockFn: ({ current, next }) => current.pathname !== next.pathname && debeProteger(),
    enableBeforeUnload: debeProteger,
    withResolver: true,
  });

  return (
    <Modal
      open={bloqueo.status === 'blocked'}
      onClose={() => bloqueo.reset?.()}
      title="¿Salir sin enviar?"
      footer={
        <Inline gap={3} justify="end">
          <Button variant="ghost" onClick={() => bloqueo.reset?.()}>
            Seguir aquí
          </Button>
          <Button variant="danger" onClick={() => bloqueo.proceed?.()}>
            Salir y descartar
          </Button>
        </Inline>
      }
    >
      <p>Tienes información sin enviar. Si sales, se perderá.</p>
    </Modal>
  );
}
