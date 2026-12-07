/*
 * Raíz de /monitoreo: no tiene pantalla propia, así que lleva al dashboard de monitoreo
 * (E8-T17) en lugar de quedar en blanco.
 */
import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/_private/monitoreo/')({
  beforeLoad: () => {
    throw redirect({ to: '/monitoreo/dashboard', replace: true });
  },
});
