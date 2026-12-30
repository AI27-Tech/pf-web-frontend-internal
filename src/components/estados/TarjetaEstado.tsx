import type { ReactNode } from 'react';
import { Card, CardBody } from '@ai27-tech/ui';

/** Marco de un estado que ocupa toda la pantalla (sin permiso, no encontrado, vacío). */
export function TarjetaEstado({ children }: { readonly children: ReactNode }) {
  return (
    <Card variant="outlined">
      <CardBody>{children}</CardBody>
    </Card>
  );
}
