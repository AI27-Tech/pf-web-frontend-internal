import { useEffect, useRef, type ReactNode } from 'react';

import { Divider, Inline, Stack } from '@ai27-tech/ui';

import { EstadoError, EstadoVacio } from '@/components/estados';
import { formatearFechaHora } from '@/lib/fechas';
import type { EntradaBitacora } from '@/lib/contracts/historicoViaje';

import { CargaBloques } from '../CargaBloques';
import type { HistoricoVm } from '../tiposSeccion';

/** Bitácora append-only: autor, texto y marca de tiempo; sin acciones por registro. */
export function BitacoraLista({
  estado,
  accionVacio,
}: {
  readonly estado: HistoricoVm['bitacora'];
  /** Acción del rol dentro del vacío; solo la recibe quien ya puede hacerla desde el encabezado. */
  readonly accionVacio?: ReactNode;
}) {
  const contenedorRef = useRef<HTMLDivElement>(null);
  const items = estado.datos?.items ?? [];
  const cantidad = items.length;

  // Las notas nuevas van al final: al crecer la lista, el contenedor baja al último registro.
  useEffect(() => {
    const contenedor = contenedorRef.current;
    if (contenedor) contenedor.scrollTop = contenedor.scrollHeight;
  }, [cantidad]);

  if (estado.cargando) {
    return <CargaBloques recurso="bitácora" />;
  }
  if (estado.error) {
    return (
      <EstadoError
        error={estado.error}
        mensaje="No se pudo cargar la bitácora."
        onReintentar={estado.reintentar}
        coleccion
      />
    );
  }
  if (items.length === 0) {
    return <EstadoVacio compacto titulo="Aún no hay notas en la bitácora." accion={accionVacio} />;
  }
  return (
    <div
      ref={contenedorRef}
      role="region"
      aria-label="Notas de la bitácora"
      // Región con scroll propio: sin tabIndex no se puede desplazar con el teclado (WCAG 2.1.1).
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      style={{
        maxHeight: '24rem',
        overflowY: 'auto',
      }}
    >
      <Stack gap={3}>
        {items.map((entrada: EntradaBitacora, indice) => (
          <Stack key={entrada.id} gap={3}>
            {indice > 0 && <Divider />}
            <Stack gap={1}>
              <Inline gap={2} align="center" wrap>
                <span className="ui-text-label-md" style={{ color: 'var(--ui-color-text)' }}>
                  {entrada.autor}
                </span>
                <time
                  dateTime={entrada.ts}
                  className="ui-text-body-xs"
                  style={{ color: 'var(--ui-color-text-muted)' }}
                >
                  {formatearFechaHora(entrada.ts)}
                </time>
              </Inline>
              <p
                className="ui-text-body-sm"
                style={{
                  margin: 0,
                  color: 'var(--ui-color-text)',
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere',
                }}
              >
                {entrada.texto}
              </p>
            </Stack>
          </Stack>
        ))}
      </Stack>
    </div>
  );
}
