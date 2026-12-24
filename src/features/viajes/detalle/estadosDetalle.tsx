import { useEffect } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import {
  Alert,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  Grid,
  Skeleton,
  SkeletonText,
  Stack,
} from '@ai27-tech/ui';
import { BloqueError } from '@/components/feedback/BloqueError';
import { useSession } from '@/context/SessionContext';

/**
 * Estado de carga (Req 5.1).
 */
export function EstadoCargando() {
  return (
    <div role="status" aria-label="Cargando detalles del viaje">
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
    </div>
  );
}

/**
 * Estado de error con accion de reintento (Req 7.1, 7.2).
 */
export function EstadoError({ onReintentar }: { readonly onReintentar: () => void }) {
  return (
    <BloqueError mensaje="No se pudo cargar el detalle del viaje." onReintentar={onReintentar} />
  );
}

/**
 * Sin permiso (403): la sesión es válida pero el rol no tiene acceso a este viaje.
 * El alcance responde 404, no 403 (Requirement T2.6).
 */
export function SinPermiso() {
  return <Alert variant="danger">No tienes permiso para ver el detalle de este viaje.</Alert>;
}

/**
 * No encontrado (404): el viaje no existe o no es visible para este usuario. No sugiere un
 * permiso faltante (Requirement T2.2).
 */
export function ViajeNoEncontrado() {
  return (
    <Card>
      <CardBody>
        <EmptyState
          role="status"
          title="Viaje no encontrado"
          description="Revisa el identificador o vuelve a la lista de viajes."
          action={
            <Link to="/viajes" className="ui-text-body-sm">
              Volver a viajes
            </Link>
          }
        />
      </CardBody>
    </Card>
  );
}

/**
 * Estado vacio: no hay datos tras carga (Req 6.1).
 */
export function EstadoVacio() {
  return (
    <Card>
      <CardBody>
        <EmptyState size="sm" title="No hay datos disponibles para este viaje." />
      </CardBody>
    </Card>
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
