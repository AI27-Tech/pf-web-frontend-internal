import { useEffect, useRef, useState } from 'react';
import { useSession } from '@/context/SessionContext';
import { esSesionInvalida } from '@/lib/api/errors';
import { listarTodosClientes } from '@/lib/api/clientes';

/**
 * Nombres de cliente por id. El catálogo se pide una vez por sujeto de la sesión: renovar el
 * token no lo vuelve a descargar. Se cancela al desmontar o al cambiar de sujeto, y un fallo
 * (que no sea de sesión) se registra en consola en vez de descartarse; los consumidores caen
 * al id cuando falta el nombre.
 *
 * `habilitado` en falso evita pedir el catálogo a un rol que no lo puede listar.
 */
export function useNombresCliente(habilitado = true) {
  const { sesion } = useSession();
  const sujeto = sesion?.usuario.id;
  const [nombres, setNombres] = useState<Record<string, string>>({});
  // Último accessToken: cambia en cada renovación y no debe reiniciar la descarga.
  const accessTokenRef = useRef(sesion?.accessToken);
  useEffect(() => {
    accessTokenRef.current = sesion?.accessToken;
  }, [sesion?.accessToken]);

  useEffect(() => {
    const accessToken = accessTokenRef.current;
    if (!sujeto || !accessToken || !habilitado) return;
    const controlador = new AbortController();
    listarTodosClientes(accessToken, controlador.signal)
      .then((clientes) => {
        const mapa: Record<string, string> = {};
        for (const cliente of clientes) mapa[cliente.id] = cliente.nombre;
        setNombres(mapa);
      })
      .catch((error: unknown) => {
        // Cancelado por el propio hook, o la sesión terminó: el flujo de sesión se encarga.
        if (controlador.signal.aborted || esSesionInvalida(error)) return;
        console.error('No se pudo cargar el catálogo de clientes', error);
      });
    return () => controlador.abort();
  }, [sujeto, habilitado]);

  return nombres;
}
