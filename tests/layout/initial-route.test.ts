/*
 * E8-T4 — Definición de terminado: "la página de inicio corresponde al rol".
 *
 * Verifica el mapeo rol → ruta inicial que la guarda usa para aterrizar a cada
 * usuario donde la tarea manda:
 *   jefe_operativo → su panel; monitorista → dashboard de monitoreo;
 *   ejecutivo → conversaciones; reaccion → emergencias.
 *
 * También comprueba, para los nueve roles, que la ruta devuelta existe en el árbol de rutas:
 * ningún rol debe aterrizar en una pantalla que no está registrada.
 */
import { describe, expect, it } from 'vitest';
import { Rol } from '@ai27-tech/contracts/roles';
import { router } from '@/app/router';
import { getInitialRouteForRole } from '@/lib/hooks/useInitialRoute';

describe('E8-T4 · inicio por rol', () => {
  it('jefe_operativo aterriza en su panel (E8-T20)', () => {
    expect(getInitialRouteForRole(Rol.JefeOperativo)).toBe('/jefe-operativo/panel');
  });

  it('monitorista, supervisor y coordinador van al dashboard de monitoreo (E8-T17)', () => {
    expect(getInitialRouteForRole(Rol.Monitorista)).toBe('/monitoreo/dashboard');
    expect(getInitialRouteForRole(Rol.Supervisor)).toBe('/monitoreo/dashboard');
    expect(getInitialRouteForRole(Rol.Coordinador)).toBe('/monitoreo/dashboard');
  });

  it('administrador aterriza en el dashboard de monitoreo (DEC-156 #4)', () => {
    expect(getInitialRouteForRole(Rol.Administrador)).toBe('/monitoreo/dashboard');
  });

  it('ejecutivo aterriza en la bandeja de conversaciones (E8-T15)', () => {
    expect(getInitialRouteForRole(Rol.Ejecutivo)).toBe('/conversaciones');
  });

  it('reaccion aterriza en la bandeja de emergencias (E7-T1)', () => {
    expect(getInitialRouteForRole(Rol.Reaccion)).toBe('/emergencias');
  });

  it('cotizacion aterriza en la bandeja de solicitudes', () => {
    expect(getInitialRouteForRole(Rol.Cotizacion)).toBe('/solicitudes');
  });

  it('cliente no entra al panel: va al login (DEC-054, DEC-141 #2)', () => {
    expect(getInitialRouteForRole(Rol.Cliente)).toBe('/login');
  });

  it.each(Object.values(Rol))('%s aterriza en una ruta que existe en el árbol de rutas', (rol) => {
    const rutasRegistradas = Object.keys(router.routesByPath);
    expect(rutasRegistradas).toContain(getInitialRouteForRole(rol));
  });
});
