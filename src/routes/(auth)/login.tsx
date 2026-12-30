/* Ruta pública de login. */
import { useEffect, useState } from 'react';
import { Toast, ToastContainer } from '@ai27-tech/ui';
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router';

import LoginForm from '@/features/sesion/LoginForm';
import type { SessionCutReason } from '@/lib/api/sessionCut';
import { tokenStore } from '@/lib/api/tokenStore';
import { DESTINO_POR_DEFECTO, destinoRedirectSeguro } from '@/lib/redireccion';

type LoginSearch = {
  redirect?: string;
  motivo?: SessionCutReason;
  /** La sesión se cortó con datos sin enviar. */
  capturaPerdida?: true;
};

/** Texto del aviso según el motivo del corte. */
const AVISO_POR_MOTIVO: Record<SessionCutReason, string> = {
  sesion_finalizada: 'Tu sesión finalizó. Inicia sesión de nuevo para continuar.',
  // El refresco devolvió un rol de audiencia Cliente (DEC-054, DEC-141 #2).
  cuenta_de_cliente: 'Esta cuenta es del portal de clientes.',
  cierre_no_confirmado:
    'Saliste de este equipo, pero el servidor no confirmó el cierre. Tu sesión caducará sola.',
};

function esMotivo(valor: unknown): valor is SessionCutReason {
  return (
    valor === 'sesion_finalizada' ||
    valor === 'cuenta_de_cliente' ||
    valor === 'cierre_no_confirmado'
  );
}

export const Route = createFileRoute('/(auth)/login')({
  validateSearch: (search: Record<string, unknown>): LoginSearch => {
    // `redirect` llega de la URL: solo se conserva una ruta interna (ver `lib/redireccion.ts`).
    const destino = destinoRedirectSeguro(search['redirect']);
    return {
      ...(destino !== undefined ? { redirect: destino } : {}),
      ...(esMotivo(search['motivo']) ? { motivo: search['motivo'] } : {}),
      ...(search['capturaPerdida'] === true ? { capturaPerdida: true as const } : {}),
    };
  },
  beforeLoad: ({ search }) => {
    if (tokenStore.cargar()) {
      throw redirect({ to: search.redirect ?? DESTINO_POR_DEFECTO });
    }
  },
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();

  // El aviso se toma una vez al montar y se retira de la URL: recargar no lo repite.
  const [aviso] = useState(() =>
    search.motivo === undefined
      ? null
      : {
          motivo: search.motivo,
          texto:
            search.motivo === 'sesion_finalizada' && search.capturaPerdida === true
              ? 'Tu sesión finalizó. La información capturada no se envió. Inicia sesión de nuevo para continuar.'
              : AVISO_POR_MOTIVO[search.motivo],
        },
  );
  const { motivo, capturaPerdida, redirect } = search;
  useEffect(() => {
    if (motivo === undefined && capturaPerdida === undefined) return;
    void navigate({
      to: '/login',
      search: redirect !== undefined ? { redirect } : {},
      replace: true,
    });
  }, [motivo, capturaPerdida, redirect, navigate]);

  function handleSuccess() {
    void navigate({ to: search.redirect ?? DESTINO_POR_DEFECTO });
  }

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <aside className="bg-primary text-on-primary relative hidden flex-col justify-between overflow-hidden p-10 lg:flex">
        <div className="absolute inset-0" aria-hidden="true" />
        <div className="relative flex items-center gap-2">
          <span className="bg-on-primary/10 text-on-primary flex size-9 items-center justify-center rounded-md text-lg font-bold">
            A
          </span>
          <span className="text-on-primary text-lg font-semibold">AI27</span>
        </div>
        <div className="relative flex flex-col gap-2">
          <h2 className="text-on-primary text-2xl font-semibold">
            Seguridad Logística Inteligente
          </h2>
          <p className="text-on-primary/80 max-w-sm text-sm font-light">
            Plataforma avanzada para la gestión, monitoreo y protección de tus operaciones en tiempo
            real.
          </p>
        </div>
      </aside>

      <section className="bg-surface flex items-center justify-center p-6 sm:p-10">
        {aviso !== null && (
          <ToastContainer position="top-right">
            <Toast
              variant={aviso.motivo === 'sesion_finalizada' ? 'info' : 'warning'}
              title={aviso.texto}
            />
          </ToastContainer>
        )}
        <LoginForm onSuccess={handleSuccess} />
      </section>
    </main>
  );
}
