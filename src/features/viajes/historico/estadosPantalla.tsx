/*
 * Estado propio del histórico del viaje: sesión no autorizada. Sin permiso y no encontrado son
 * los compartidos de `components/estados` y `features/viajes/ViajeNoEncontrado`.
 */
import { Alert, Card, CardBody } from '@ai27-tech/ui';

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
