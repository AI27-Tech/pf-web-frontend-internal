import { useEffect, useRef } from 'react';

import { Divider, EmptyState, Inline, Stack } from '@ai27-tech/ui';

import { BloqueError } from '@/components/feedback/BloqueError';
import { formatearFechaHora } from '@/lib/fechas';
import type { EntradaBitacora } from '@/lib/contracts/historicoViaje';

import { CargaBloques } from '../CargaBloques';
import type { HistoricoVm } from '../tiposSeccion';

/** Bitácora append-only: autor, texto y marca de tiempo; sin acciones por registro. */
export function BitacoraLista({ estado }: { readonly estado: HistoricoVm['bitacora'] }) {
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
      <BloqueError mensaje="No se pudo cargar la bitácora." onReintentar={estado.reintentar} />
    );
  }
  if (items.length === 0) {
    return <EmptyState size="sm" title="Aún no hay notas en la bitácora." />;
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
