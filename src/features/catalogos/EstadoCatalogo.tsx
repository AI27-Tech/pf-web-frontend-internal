import { Badge } from '@ai27-tech/ui';

/** Activa/Inactiva (vehículo, `a`) o Activo/Inactivo (custodio, `o`). */
export function EstadoCatalogo({
  activo,
  genero,
}: {
  readonly activo: boolean;
  readonly genero: 'a' | 'o';
}) {
  return (
    <Badge variant={activo ? 'secure' : 'neutral'}>
      {activo ? `Activ${genero}` : `Inactiv${genero}`}
    </Badge>
  );
}
