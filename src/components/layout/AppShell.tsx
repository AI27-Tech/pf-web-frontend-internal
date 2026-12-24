/*
 * AppShell — Envoltorio de la aplicación privada.
 *
 * Usa SOLO estilos de @ai27-tech/ui:
 * - Variables CSS de colores, espaciado, tipografía
 * - El Sidebar maneja su propio ancho y colapso (no lo forzamos aquí)
 * - La identidad de sesión (rol y alcance) vive en el pie del sidebar
 */

import { useState } from 'react';
import { Alert, Button } from '@ai27-tech/ui';
import { useNavigate, useRouterState } from '@tanstack/react-router';

import { useSession } from '@/context/SessionContext';
import { guardarMenuColapsado, leerMenuColapsado } from '@/lib/menuColapsado';
import { NavigationSidebar } from './NavigationSidebar';

/** Ancho máximo del contenido: en pantallas anchas no se estira de borde a borde. */
const ANCHO_MAXIMO_CONTENIDO = '90rem';
/** Pantallas que ocupan todo el ancho disponible (bandeja de conversaciones). */
const RUTAS_ANCHO_COMPLETO = ['/conversaciones'];

interface AppShellProps {
  children?: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { usuario, renovacionFallida, logout } = useSession();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (estado) => estado.location.pathname });
  const anchoCompleto = RUTAS_ANCHO_COMPLETO.includes(pathname.replace(/\/$/, ''));
  const [collapsed, setCollapsed] = useState(leerMenuColapsado);
  const alternarMenu = () =>
    setCollapsed((prev) => {
      guardarMenuColapsado(!prev);
      return !prev;
    });

  const handleLogout = async () => {
    // Navega al login antes de limpiar la sesión. Si se limpiara primero, AppShell
    // pintaría su estado "Sin sesión" mientras la navegación espera al servidor.
    void navigate({ to: '/login' });
    const confirmado = await logout();
    // Si bff no confirmó el cierre, el login lo avisa; la sesión local ya está limpia.
    if (!confirmado) void navigate({ to: '/login', search: { motivo: 'cierre_no_confirmado' } });
  };

  if (!usuario) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          backgroundColor: 'var(--ui-color-surface-muted)',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <h1
            style={{
              fontSize: 'var(--ui-text-headline-lg-size)',
              fontWeight: 'var(--ui-text-headline-lg-weight)',
              color: 'var(--ui-color-text)',
              margin: 0,
            }}
          >
            Sin sesión activa
          </h1>
          <p
            style={{
              marginTop: 'var(--ui-space-4)',
              fontSize: 'var(--ui-font-size-sm)',
              color: 'var(--ui-color-text-muted)',
            }}
          >
            Por favor, inicia sesión para continuar.
          </p>
          <div style={{ marginTop: 'var(--ui-space-4)' }}>
            <Button onClick={() => void navigate({ to: '/login' })}>Ir a iniciar sesión</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        height: '100vh',
        overflow: 'hidden',
      }}
    >
      {/* Enlace para saltar la navegación: solo se ve al recibir foco con el teclado. */}
      <a
        href="#contenido-principal"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50"
        style={{
          padding: 'var(--ui-space-2) var(--ui-space-4)',
          backgroundColor: 'var(--ui-color-surface)',
          color: 'var(--ui-color-text)',
        }}
      >
        Saltar al contenido
      </a>
      {/* Sidebar: ocupa la altura completa a la izquierda; maneja su propio ancho.
          El cierre de sesión vive en el modal de configuración del grupo "Cuenta". */}
      <NavigationSidebar
        collapsed={collapsed}
        onToggleCollapse={alternarMenu}
        onLogout={handleLogout}
      />

      {/* Columna derecha: contenido */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          minWidth: 0,
        }}
      >
        {/* Aviso previo al corte: la renovación del token falla y se sigue reintentando */}
        {renovacionFallida && (
          <Alert variant="warning" title="No pudimos renovar tu sesión">
            Hay un problema de conexión. Seguimos intentándolo; si no se logra antes de que venza,
            tendrás que iniciar sesión de nuevo. Guarda lo que estés capturando.
          </Alert>
        )}

        {/* Área de contenido */}
        <main
          id="contenido-principal"
          tabIndex={-1}
          style={{
            flex: 1,
            backgroundColor: 'var(--ui-color-surface-muted)',
            padding: 'var(--ui-space-6)',
            overflow: 'auto',
          }}
        >
          <div
            style={
              anchoCompleto ? undefined : { maxWidth: ANCHO_MAXIMO_CONTENIDO, marginInline: 'auto' }
            }
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
