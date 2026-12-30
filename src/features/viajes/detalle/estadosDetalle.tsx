import { useEffect } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Card, CardBody, CardHeader, Grid, Skeleton, SkeletonText, Stack } from '@ai27-tech/ui';
import { EstadoCarga } from '@/components/estados';
import { useSession } from '@/context/SessionContext';

/**
 * Estado de carga (Req 5.1): esqueleto con la estructura del detalle dentro del
 * `EstadoCarga` compartido.
 */
export function EstadoCargando() {
  return (
    <EstadoCarga etiqueta="Cargando detalles del viaje">
      <Stack gap={4}>
        <Card>
          <CardHeader>
            <SkeletonText lines={1} />
          </CardHeader>
          <CardBody>
            <Skeleton width="100%" height="1.5rem" />
          </CardBody>
        </Card>
        <Grid minItemWidth="12rem" gap={4}>
          <Card>
            <CardBody>
              <SkeletonText lines={2} />
            </CardBody>
          </Card>
          <Card>
            <CardBody>
              <SkeletonText lines={2} />
            </CardBody>
          </Card>
        </Grid>
        <Grid minItemWidth="22rem" gap={4}>
          <Stack gap={4}>
            <Card>
              <CardHeader>
                <SkeletonText lines={1} />
              </CardHeader>
              <CardBody>
                <SkeletonText lines={4} />
              </CardBody>
            </Card>
          </Stack>
          <Stack gap={4}>
            <Card>
              <CardHeader>
                <SkeletonText lines={1} />
              </CardHeader>
              <CardBody>
                <SkeletonText lines={3} />
              </CardBody>
            </Card>
            <Card>
              <CardBody>
                <SkeletonText lines={2} />
              </CardBody>
            </Card>
          </Stack>
        </Grid>
      </Stack>
    </EstadoCarga>
  );
}

/**
 * Delegacion de sesion en 401 (Req 7.3).
 */
export function DelegacionSesion() {
  const { logout } = useSession();
  const navigate = useNavigate();
  useEffect(() => {
    void (async () => {
      await logout();
      void navigate({ to: '/login', search: { redirect: '/viajes' } });
    })();
  }, [logout, navigate]);
  return null;
}
