/*
 * Estados de pantalla del histórico del viaje: sesión no autorizada, sin permiso y
 * viaje no encontrado. Se separan de `HistoricoViaje` sin cambiar su texto ni su marcado.
 */
import { Alert, Card, CardBody, EmptyState } from '@ai27-tech/ui';

/** Delegación al AppShell cuando la sesión no autoriza (401/sesión finalizada). */
export function DelegacionSesion() {
  return (
    <Card variant="outlined">
      <CardBody>
        <Alert variant="danger">
          Tu sesión no está autorizada. Vuelve a iniciar sesión para ver el histórico.
        </Alert>
      </CardBody>
    </Card>
  );
}

/** Sin permiso (403): la sesión es válida pero el rol no tiene acceso al histórico. */
export function SinPermiso() {
  return (
    <Card variant="outlined">
      <CardBody>
        <Alert variant="danger">No tienes permiso para ver el histórico de este viaje.</Alert>
      </CardBody>
    </Card>
  );
}

/** No encontrado (404): el viaje no existe o queda fuera del alcance. No sugiere un permiso. */
export function ViajeNoEncontrado() {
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
    </Card>
  );
}
