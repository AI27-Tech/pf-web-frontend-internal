/*
 * Estados de pantalla de la ficha técnica: carga, error, vacío, no encontrado, sin permiso
 * y delegación de la sesión vencida.
 */

import { useEffect } from 'react';

import {
  Alert,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  EmptyState,
  Grid,
  Inline,
  Skeleton,
  SkeletonTable,
  SkeletonText,
  Stack,
} from '@ai27-tech/ui';
import { useNavigate } from '@tanstack/react-router';

import { BloqueError } from '@/components/feedback/BloqueError';
import { useSession } from '@/context/SessionContext';

/** Esqueleto con la estructura de la vista: mismas columnas, tarjetas y listas de datos. */
export function EstadoCargando() {
  const celdasTracto = [0, 1, 2, 3, 4];
  const gpsSimulados = [0, 1, 2];
  return (
    <div role="status" aria-label="Cargando la ficha técnica">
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
    </div>
  );
}

export function EstadoError({ onReintentar }: { readonly onReintentar: () => void }) {
  return (
    <Card variant="outlined">
      <CardBody>
        <BloqueError
          mensaje="No se pudo cargar la ficha técnica del viaje."
          onReintentar={onReintentar}
        />
      </CardBody>
    </Card>
  );
}

export function EstadoVacio({ mensaje }: { readonly mensaje: string }) {
  return (
    <Card>
      <CardBody>
        <EmptyState size="sm" title={mensaje} />
      </CardBody>
    </Card>
  );
}

/** 404: el viaje no existe o queda fuera del alcance. No sugiere un permiso faltante (T2.2). */
export function ViajeNoEncontrado({ onVolver }: { readonly onVolver: () => void }) {
  return (
    <Card variant="outlined">
      <CardBody>
        <EmptyState
          role="status"
          size="sm"
          title="Viaje no encontrado"
          description="Revisa el identificador o vuelve a la lista de viajes."
        />
      </CardBody>
      <CardFooter>
        <Button variant="secondary" type="button" onClick={onVolver}>
          Volver a viajes
        </Button>
      </CardFooter>
    </Card>
  );
}

export function SinPermiso({ onVolver }: { readonly onVolver: () => void }) {
  return (
    <Card variant="outlined">
      <CardBody>
        <Alert variant="danger">No tienes permiso para ver la ficha técnica de este viaje.</Alert>
      </CardBody>
      <CardFooter>
        <Button variant="secondary" type="button" onClick={onVolver}>
          Volver al detalle
        </Button>
      </CardFooter>
    </Card>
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
