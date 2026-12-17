import { Badge, Inline } from '@ai27-tech/ui';
import { formatearHora } from '@/lib/fechas';
import type { RazonCompositor } from './afordancias';

// Texto provisional: Producto aún no lo aprueba. Del pool y de "reclamada por otra persona" no
// hay texto aquí: la etiqueta de la cabecera ("En el pool", "Otra persona") ya lo dice.
const TEXTO_RAZON: Partial<Record<Exclude<RazonCompositor, null>, string>> = {
  solo_lectura: 'La conversación está en solo lectura.',
};

export function BannerEstado({
  razon,
  desactualizada,
  actualizadoEn,
}: {
  razon: RazonCompositor;
  desactualizada?: boolean;
  actualizadoEn?: Date | null;
}) {
  const texto = razon ? (TEXTO_RAZON[razon] ?? null) : null;
  if (!texto && !desactualizada && !actualizadoEn) return null;
  return (
    <Inline gap={2} wrap align="stretch" aria-live="polite">
      {texto && <Badge variant="neutral">{texto}</Badge>}
      {desactualizada && <Badge variant="warning">La vista puede estar desactualizada.</Badge>}
      {actualizadoEn && <small>Actualizado: {formatearHora(actualizadoEn)}</small>}
    </Inline>
  );
}
