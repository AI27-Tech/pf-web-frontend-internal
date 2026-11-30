// BRECHA-UI: compositor propio; la librería tiene MessageComposer por evaluar (BRECHAS-UI #5).
import type { KeyboardEvent } from 'react';
import { Send } from 'lucide-react';
import { Button } from '@ai27-tech/ui';
import estilos from './conversaciones.module.css';

interface CompositorProps {
  borrador: string;
  setBorrador: (v: string) => void;
  onEnviar: (v: string) => void;
  /** Quién no es el responsable, no puede responder o ya está enviando. */
  deshabilitado: boolean;
  placeholder: string;
}

/** Caja de respuesta con el botón de enviar adentro. Enter envía; Shift+Enter hace salto. */
export function Compositor({
  borrador,
  setBorrador,
  onEnviar,
  deshabilitado,
  placeholder,
}: CompositorProps) {
  const vacio = !borrador.trim();
  const enviar = () => {
    if (deshabilitado || vacio) return;
    onEnviar(borrador);
  };
  // No se interpreta Enter mientras se compone con IME.
  const alTeclear = (evento: KeyboardEvent<HTMLTextAreaElement>) => {
    if (evento.key !== 'Enter' || evento.shiftKey || evento.nativeEvent.isComposing) return;
    evento.preventDefault();
    enviar();
  };
  return (
    <div className={estilos.compositor}>
      <textarea
        className={estilos.compositorTexto}
        value={borrador}
        onChange={(evento) => setBorrador(evento.target.value)}
        onKeyDown={alTeclear}
        disabled={deshabilitado}
        rows={2}
        aria-label="Mensaje"
        placeholder={placeholder}
      />
      <div className={estilos.compositorEnviar}>
        <Button
          variant="ghost"
          size="sm"
          onClick={enviar}
          disabled={deshabilitado || vacio}
          aria-label="Enviar mensaje"
        >
          <Send aria-hidden="true" size={18} />
        </Button>
      </div>
    </div>
  );
}
