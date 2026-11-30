// BRECHA-UI: estilos de fila de lista seleccionable propios (BRECHAS-UI #2).
import { Badge } from '@ai27-tech/ui';
import type { Conversacion } from '@/lib/contracts/conversaciones';
import { capacidades } from './afordancias';
import estilos from './conversaciones.module.css';

/** Estado de una conversación para quien mira: reclamo, atendida y sin respuesta. */
export function EtiquetasConversacion({
  conversacion,
  sujetoId,
}: {
  conversacion: Conversacion;
  sujetoId: string;
}) {
  const c = capacidades(conversacion, sujetoId);
  const estado = !conversacion.reclamo_activo
    ? 'En el pool'
    : c.puedeResponder
      ? 'Tuya'
      : 'Otra persona';
  return (
    <span className={estilos.etiquetas}>
      <Badge variant={c.puedeResponder ? 'secure' : 'neutral'}>{estado}</Badge>
      {conversacion.atendida_en && <Badge variant="secure">Atendida</Badge>}
      {/* El cliente escribió y AI27 no ha respondido (DEC-148 #54; E10-HU-038). */}
      {conversacion.sin_respuesta && <Badge variant="warning">Sin respuesta</Badge>}
    </span>
  );
}
