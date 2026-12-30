/*
 * Estados propios de la ficha técnica: el esqueleto con la estructura de la vista y la
 * delegación de la sesión vencida. Los demás estados son los compartidos de `components/estados`.
 */
import { useEffect } from 'react';
import {
  Card,
  CardBody,
  CardHeader,
  Grid,
  Inline,
  Skeleton,
  SkeletonTable,
  SkeletonText,
  Stack,
} from '@ai27-tech/ui';
import { useNavigate } from '@tanstack/react-router';
import { EstadoCarga } from '@/components/estados';
import { useSession } from '@/context/SessionContext';
/** Esqueleto con la estructura de la vista: mismas columnas, tarjetas y listas de datos. */
export function EstadoCargando() {
  const celdasTracto = [0, 1, 2, 3, 4];
  const gpsSimulados = [0, 1, 2];
  return (
    <EstadoCarga etiqueta="Cargando la ficha técnica">
      <Grid minItemWidth="22rem" gap={4}>
        <Stack gap={4}>
          <Card>
            <CardBody>
              <Stack gap={5}>
                <Stack gap={3}>
                  <SkeletonText lines={1} />
                  <SkeletonText lines={1} />
                </Stack>
                <Stack gap={3}>
                  <SkeletonText lines={1} />
                  <SkeletonText lines={3} />
                </Stack>
              </Stack>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <Stack gap={3}>
                <SkeletonText lines={1} />
                <Stack gap={2}>
                  <Inline gap={2} align="center">
                    <Skeleton width="6rem" height="1rem" />
                    <Skeleton width="4rem" height="1.25rem" />
                  </Inline>
                  <Grid minItemWidth="8rem" gap={3}>
                    <SkeletonText lines={2} />
                    <SkeletonText lines={2} />
                  </Grid>
                </Stack>
              </Stack>
            </CardBody>
          </Card>
        </Stack>

        <Stack gap={4}>
          <Card>
            <CardHeader>
              <Inline gap={2} justify="between" align="center" wrap={false}>
                <Skeleton width="10rem" height="1rem" />
                <Skeleton width="6rem" height="2rem" />
              </Inline>
            </CardHeader>
            <CardBody>
              <Stack gap={4}>
                <Stack gap={2}>
                  <SkeletonText lines={1} />
                  <Grid minItemWidth="8rem" gap={3}>
                    {celdasTracto.map((celda) => (
                      <SkeletonText key={celda} lines={2} />
                    ))}
                  </Grid>
                </Stack>
                <Stack gap={2}>
                  <SkeletonText lines={1} />
                  <SkeletonTable rows={2} columns={4} density="compact" />
                </Stack>
                <Stack gap={2}>
                  <SkeletonText lines={1} />
                  <Inline gap={2} wrap>
                    {gpsSimulados.map((gps) => (
                      <Skeleton key={gps} width="6rem" height="1.25rem" />
                    ))}
                  </Inline>
                </Stack>
              </Stack>
            </CardBody>
          </Card>
        </Stack>
      </Grid>
    </EstadoCarga>
  );
}

export function DelegacionSesion({ id }: { readonly id: string }) {
  const { logout } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    void (async () => {
      await logout();
      void navigate({ to: '/login', search: { redirect: `/viajes/${id}/ficha` } });
    })();
  }, [id, logout, navigate]);

  return null;
}
