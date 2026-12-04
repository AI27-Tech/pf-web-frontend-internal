import { Badge, Button, EmptyState, Inline, Stack, Table } from '@ai27-tech/ui';
import type { Column } from '@ai27-tech/ui';
import type { NotaEmergencia } from '@/lib/contracts/emergencias';
import { formatearFechaHora } from '@/lib/fechas';
import { useCasoActual } from './CasoEmergenciaContexto';

const ETIQUETA_AUTOR: Record<NotaEmergencia['audiencia_autor'], string> = {
  Cliente: 'Cliente',
  Interno: 'Interno',
};

const COLUMNAS_NOTAS: Column<NotaEmergencia>[] = [
  {
    key: 'creado_en',
    header: 'Fecha',
    width: '170px',
    cell: (nota) => <time dateTime={nota.creado_en}>{formatearFechaHora(nota.creado_en)}</time>,
  },
  {
    key: 'autor',
    header: 'Registrada por',
    width: '220px',
    cell: (nota) => (
      <Inline gap={2} wrap align="center">
        <span>{ETIQUETA_AUTOR[nota.audiencia_autor]}</span>
        {nota.es_resolucion && <Badge variant="secure">Nota de resolución</Badge>}
      </Inline>
    ),
  },
  {
    key: 'cuerpo',
    header: 'Nota',
    cell: (nota) => <span style={{ whiteSpace: 'pre-wrap' }}>{nota.cuerpo}</span>,
  },
];

/** Sección «Bitácora»: registro de notas del caso, con paginación por cursor. */
export function BitacoraEmergencia() {
  const { notas, hayMasNotas, cargandoMasNotas, onCargarMasNotas } = useCasoActual();
  return (
    <Stack gap={2}>
      <Table
        aria-label="Bitácora de notas del caso"
        columns={COLUMNAS_NOTAS}
        data={notas}
        rowKey={(nota) => nota.id}
        hoverable={false}
        emptyState={<EmptyState size="sm" title="Aún no hay notas." />}
      />
      {hayMasNotas && (
        <Button variant="outline" onClick={onCargarMasNotas} disabled={cargandoMasNotas}>
          {cargandoMasNotas ? 'Cargando...' : 'Cargar más notas'}
        </Button>
      )}
    </Stack>
  );
}
