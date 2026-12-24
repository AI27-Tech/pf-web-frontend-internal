import { Inline, Skeleton, SkeletonText, Stack } from '@ai27-tech/ui';
import { EstadoCarga } from '@/components/estados';

/** Esqueleto de la bitácora y de las incidencias: bloques con autor, hora y texto. */
export function CargaBloques({ recurso }: { readonly recurso: string }) {
  const bloques = [0, 1, 2];
  return (
    <EstadoCarga etiqueta={`Cargando ${recurso}`}>
      <Stack gap={3}>
        {bloques.map((bloque) => (
          <Stack key={bloque} gap={2}>
            <Inline gap={2} align="center">
              <Skeleton width="6rem" height="1rem" />
              <Skeleton width="8rem" height="0.875rem" />
            </Inline>
            <SkeletonText lines={2} />
          </Stack>
        ))}
      </Stack>
    </EstadoCarga>
  );
}
