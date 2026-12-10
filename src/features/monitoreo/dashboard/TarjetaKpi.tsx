import type { ReactNode } from 'react';
import { SkeletonText } from '@ai27-tech/ui';

export interface TarjetaKpiProps {
  /** Icono de `lucide-react`, decorativo. */
  readonly icono: ReactNode;
  readonly etiqueta: string;
  readonly valor: ReactNode;
  /** Unidad atenuada junto a la cifra, p. ej. «viajes». */
  readonly unidad?: string | undefined;
  readonly cargando?: boolean;
}

export function TarjetaKpi({ icono, etiqueta, valor, unidad, cargando = false }: TarjetaKpiProps) {
  return (
    <div style={{ display: 'grid', gap: 'var(--ui-space-1)', minWidth: 0 }}>
      <div
        className="ui-text-label-sm"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--ui-space-2)',
          color: 'var(--ui-color-text-muted)',
          textTransform: 'uppercase',
          whiteSpace: 'nowrap',
          letterSpacing: '0.02em',
        }}
      >
        <span aria-hidden="true" style={{ display: 'inline-flex' }}>
          {icono}
        </span>
        {etiqueta}
      </div>
      {cargando ? (
        <SkeletonText lines={1} />
      ) : (
        <div style={{ color: 'var(--ui-color-text)' }}>
          <span className="ui-text-headline-sm">{valor}</span>
          {unidad && (
            <span className="ui-text-body-sm" style={{ color: 'var(--ui-color-text-muted)' }}>
              {' '}
              {unidad}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
