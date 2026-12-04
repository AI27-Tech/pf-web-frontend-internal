// BRECHA-UI: estilos de fila de lista seleccionable propios (BRECHAS-UI #2).
import { Badge } from '@ai27-tech/ui';
import type { Conversacion } from '@/lib/contracts/conversaciones';
import estilos from './conversaciones.module.css';

/** Estado de una conversación para quien mira: reclamo, atendida y sin respuesta. */
export function EtiquetasConversacion({
  conversacion,
  sujetoId,
}: {
  conversacion: Conversacion;
  sujetoId: string;
}) {
  // Quién tiene el reclamo, no si se puede escribir: una conversación propia con la ventana
  // vencida sigue siendo "Tuya".
  const esMia = conversacion.reclamo_activo?.responsable_id === sujetoId;
  const estado = !conversacion.reclamo_activo ? 'En el pool' : esMia ? 'Tuya' : 'Otra persona';
  return (
    <span className={estilos.etiquetas}>
      <Badge variant={esMia ? 'secure' : 'neutral'}>{estado}</Badge>
      {conversacion.atendida_en && <Badge variant="secure">Atendida</Badge>}
      {/* El cliente escribió y AI27 no ha respondido (DEC-148 #54; E10-HU-038). */}
      {conversacion.sin_respuesta && <Badge variant="warning">Sin respuesta</Badge>}
    </span>
  );
}
