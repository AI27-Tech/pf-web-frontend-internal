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
import { cortarSesion, onCut, restablecerCorte } from '@/lib/api/sessionCut';
import { tokenStore } from '@/lib/api/tokenStore';
import { backoffDelay } from '@/lib/backoff';
import { hayCapturaPendiente } from '@/lib/capturaPendiente';
import {
  SESSION_REFRESH_MARGIN_MS,
  SESSION_RETRY_BASE_MS,
  SESSION_RETRY_MAX_MS,
} from '@/lib/constants';
import type { CredencialesEntrada, Sesion, Usuario } from '@/lib/contracts';
import { router } from '@/app/router';

interface SessionValue {
  /** Sesión activa, o null si no hay nadie autenticado. */
  sesion: Sesion | null;
  /** Usuario activo, atajo de `sesion?.usuario`. */
  usuario: Usuario | null;
  /** true mientras el comando de login está en vuelo. */
  authenticating: boolean;
  /**
   * true si la renovación del token falló por red o 5xx y se sigue reintentando: la sesión
   * se corta si el token expira sin renovarse. La pantalla lo avisa para que se guarde el trabajo.
   */
  renovacionFallida: boolean;
  /** Inicia sesión. Lanza ApiError('credencialesInvalidas') si fallan. */
  login: (credenciales: CredencialesEntrada) => Promise<void>;
  /**
   * Cierra la sesión local y avisa a bff. La sesión local se limpia siempre; devuelve `false` si
   * bff no confirmó el cierre (la sesión del servidor puede seguir viva hasta que expire).
   */
  logout: () => Promise<boolean>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { readonly children: ReactNode }) {
  const queryClient = useQueryClient();
  const [sesion, setSesion] = useState<Sesion | null>(() => tokenStore.cargar());
  const [authenticating, setAuthenticating] = useState(false);
  const [renovacionFallida, setRenovacionFallida] = useState(false);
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
      // Una sesión nueva (o ninguna) deja atrás el aviso de renovación fallida.
      setRenovacionFallida(false);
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
    if (!current) return true;
    try {
      await cerrarSesion(current.accessToken);
      return true;
    } catch {
      // El estado local ya está limpio; el llamador avisa que el servidor no confirmó el cierre.
      return false;
    }
  }, [sesion, applySession]);

  useEffect(
    () =>
      onCut((motivo) => {
        // Se lee antes de navegar: al desmontarse, las pantallas dejan de contar como captura.
        const capturaPerdida = hayCapturaPendiente();
        applySession(null);
        void router.navigate({
          to: '/login',
          search: {
            redirect: router.state.location.href,
            motivo,
            ...(capturaPerdida ? { capturaPerdida: true as const } : {}),
          },
        });
      }),
    [applySession],
  );

  useEffect(() => {
    const refreshToken = sesion?.refreshToken;
    if (!sesion || !refreshToken) return;
    const { expiraEn } = sesion;
    let cancelado = false;
    let attempt = 0;
    let timer: ReturnType<typeof setTimeout>;

    const renovar = async () => {
      try {
        // El mismo refresco compartido que usa client.ts ante un 401 (refreshCoordinator).
        applySession(await refrescarSesionCoordinado(refreshToken));
      } catch (error) {
        if (cancelado) return;
        // 401 o corte ya ejecutado (p. ej. cuenta de audiencia Cliente): la sesión termina.
        if (esSesionInvalida(error)) {
          applySession(null);
          return;
        }
        // Red o 5xx: el token sigue valendo hasta `expiraEn`, así que se reintenta con espera
        // creciente (sin pasarse de la expiración). Si no alcanza, se corta la sesión.
        const restante = expiraEn - Date.now();
        if (restante <= 0) {
          cortarSesion();
          return;
        }
        setRenovacionFallida(true);
        attempt += 1;
        const espera = backoffDelay(attempt, SESSION_RETRY_BASE_MS, SESSION_RETRY_MAX_MS);
        timer = setTimeout(() => void renovar(), Math.min(espera, restante));
      }
    };

    const delay = Math.max(0, expiraEn - Date.now() - SESSION_REFRESH_MARGIN_MS);
    timer = setTimeout(() => void renovar(), delay);
    return () => {
      cancelado = true;
      clearTimeout(timer);
    };
  }, [sesion, applySession]);

  const value = useMemo<SessionValue>(
    () => ({
      sesion,
      usuario: sesion?.usuario ?? null,
      authenticating,
      renovacionFallida,
      login,
      logout,
    }),
    [sesion, authenticating, renovacionFallida, login, logout],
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
