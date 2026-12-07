/*
 * Raíz de /jefe-operativo: no tiene pantalla propia, así que lleva al panel del Jefe Operativo
 * (E8-T20) en lugar de quedar en blanco.
 */
import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/_private/jefe-operativo/')({
  beforeLoad: () => {
    throw redirect({ to: '/jefe-operativo/panel', replace: true });
  },
});
