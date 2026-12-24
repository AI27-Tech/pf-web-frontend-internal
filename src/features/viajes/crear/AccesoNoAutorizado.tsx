/* Bloqueo de la pantalla de creación para roles sin `viaje.crear`. */

import { Alert, Button, Card, CardBody, CardFooter } from '@ai27-tech/ui';

export function AccesoNoAutorizado({ onVolver }: { readonly onVolver: () => void }) {
  return (
    <Card variant="outlined">
      <CardBody>
        <Alert variant="danger">
          Este flujo está disponible para los roles Jefe Operativo y Administrador.
        </Alert>
      </CardBody>
      <CardFooter>
        <Button variant="secondary" onClick={onVolver}>
          Volver a viajes
        </Button>
      </CardFooter>
    </Card>
  );
}
