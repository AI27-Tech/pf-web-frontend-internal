/*
 * SessionContext — la sesión interna viva de la app.
 *
 * Exporta su Provider y su hook de consumo juntos a propósito (ver la nota en
 * eslint.config.js sobre react-refresh en src/context/).
 *
 * La caché de TanStack Query no lleva el usuario en sus claves (['mi-alcance'],
 * ['alcance', 'monitoristas'], catálogos…), así que se vacía cada vez que la
 * sesión termina (logout, corte o refresco rechazado) y cuando entra otro sujeto:
 * quien inicia sesión después en la misma pestaña no ve datos del alcance anterior.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { esSesionInvalida } from '@/lib/api/errors';
import { refrescarSesionCoordinado } from '@/lib/api/refreshCoordinator';
import { cerrarSesion, iniciarSesion } from '@/lib/api/sesion';
import { onCut, restablecerCorte } from '@/lib/api/sessionCut';
import { tokenStore } from '@/lib/api/tokenStore';
import { SESSION_REFRESH_MARGIN_MS } from '@/lib/constants';
import type { CredencialesEntrada, Sesion, Usuario } from '@/lib/contracts';
import { router } from '@/app/router';

interface SessionValue {
  /** Sesión activa, o null si no hay nadie autenticado. */
  sesion: Sesion | null;
  /** Usuario activo, atajo de `sesion?.usuario`. */
  usuario: Usuario | null;
  /** true mientras el comando de login está en vuelo. */
  authenticating: boolean;
  /** Inicia sesión. Lanza ApiError('credencialesInvalidas') si fallan. */
  login: (credenciales: CredencialesEntrada) => Promise<void>;
  /** Cierra la sesión local y avisa a bff de forma best-effort. */
  logout: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { readonly children: ReactNode }) {
  const queryClient = useQueryClient();
  const [sesion, setSesion] = useState<Sesion | null>(() => tokenStore.cargar());
  const [authenticating, setAuthenticating] = useState(false);
  // Último sujeto que tuvo sesión en esta pestaña; decide si la caché sigue siendo suya.
  const ultimoSujeto = useRef<string | null>(sesion?.usuario.id ?? null);

  const applySession = useCallback(
    (next: Sesion | null) => {
      if (next) {
        if (next.usuario.id !== ultimoSujeto.current) queryClient.clear();
        ultimoSujeto.current = next.usuario.id;
        restablecerCorte();
        tokenStore.guardar(next);
      } else {
        queryClient.clear();
        tokenStore.limpiar();
      }
      setSesion(next);
    },
    [queryClient],
  );

  const login = useCallback(
    async (credenciales: CredencialesEntrada) => {
      setAuthenticating(true);
      try {
        applySession(await iniciarSesion(credenciales));
      } finally {
        setAuthenticating(false);
      }
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    const current = sesion;
    applySession(null);
    if (current) {
      try {
        await cerrarSesion(current.accessToken);
      } catch {
        // El cierre en servidor es best-effort; el estado local ya está limpio.
      }
    }
  }, [sesion, applySession]);

  useEffect(
    () =>
      onCut((motivo) => {
        applySession(null);
        void router.navigate({
          to: '/login',
          search: { redirect: router.state.location.href, motivo },
        });
      }),
    [applySession],
  );

  useEffect(() => {
    if (!sesion?.refreshToken) return;
    const delay = Math.max(0, sesion.expiraEn - Date.now() - SESSION_REFRESH_MARGIN_MS);
    const timer = setTimeout(() => {
      void (async () => {
        try {
          // El mismo refresco compartido que usa client.ts ante un 401 (refreshCoordinator).
          applySession(await refrescarSesionCoordinado(sesion.refreshToken!));
        } catch (error) {
          // 401 o corte ya ejecutado (p. ej. cuenta de audiencia Cliente): la sesión termina.
          if (esSesionInvalida(error)) {
            applySession(null);
          }
        }
      })();
    }, delay);
    return () => clearTimeout(timer);
  }, [sesion, applySession]);

  const value = useMemo<SessionValue>(
    () => ({ sesion, usuario: sesion?.usuario ?? null, authenticating, login, logout }),
    [sesion, authenticating, login, logout],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

/** Hook de consumo. Lanza si se usa fuera del Provider: es un error de montaje. */
export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (value === null) {
    throw new Error('useSession debe usarse dentro de <SessionProvider>');
  }
  return value;
}
