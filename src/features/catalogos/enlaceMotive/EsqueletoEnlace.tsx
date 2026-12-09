/*
 * Esqueletos de carga del modal «Vehículo en Motive». Repiten la forma del contenido real para que
 * al llegar los datos nada se mueva: resumen en dos columnas, pestañas, selector y botones.
 */
import { Grid, Inline, Skeleton, Stack } from '@ai27-tech/ui';

/** Campo del resumen: etiqueta corta y valor, como un par de `DescriptionList`. */
function CampoResumen() {
  return (
    <Stack gap={1}>
      <Skeleton variant="text" width="40%" height={12} />
      <Skeleton variant="text" width="70%" height={18} />
    </Stack>
  );
}

/** Selector con su etiqueta, como `SelectorVehiculoMotive`. */
export function EsqueletoSelector() {
  return (
    <Stack gap={1} aria-hidden="true">
      <Skeleton variant="text" width={130} height={14} />
      <Skeleton variant="rect" width="100%" height={40} />
    </Stack>
  );
}

/** Modal completo: resumen, pestañas «Enlace» e «Historia», selector y fila de botones. */
export function EsqueletoModalEnlace() {
  return (
    <Stack gap={4} aria-busy="true" aria-label="Cargando enlace" role="status">
      <Grid columns={2} gap={3} aria-hidden="true">
        <CampoResumen />
        <CampoResumen />
        <CampoResumen />
        <CampoResumen />
      </Grid>
      <Inline gap={4} aria-hidden="true">
        <Skeleton variant="text" width={64} height={20} />
        <Skeleton variant="text" width={80} height={20} />
      </Inline>
      <EsqueletoSelector />
      <Inline gap={2} justify="between" aria-hidden="true">
        <Skeleton variant="rect" width={120} height={36} />
        <Skeleton variant="rect" width={90} height={36} />
      </Inline>
    </Stack>
  );
}
