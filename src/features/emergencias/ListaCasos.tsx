import { Link } from '@tanstack/react-router';
import { ShieldCheck } from 'lucide-react';
import { Alert, Button, Card, EmptyState, Stack, Table } from '@ai27-tech/ui';
import type { Column } from '@ai27-tech/ui';
import { BloqueError } from '@/components/feedback/BloqueError';
import { useSession } from '@/context/SessionContext';
import { ErrorEmergenciaNoDisponible, ErrorSinAccesoEmergencias } from '@/lib/api/emergencias';
import type { EmergenciaReaccion } from '@/lib/contracts/emergencias';
import { formatearFechaHora, formatearRelativo } from '@/lib/fechas';
import { BannerActualizacion } from './BannerActualizacion';
import {
  EstadoEmergenciaBadge,
  OrigenEmergenciaBadge,
  ResponsableBadge,
} from './EstadoEmergenciaBadge';

interface ListaCasosProps {
  items: EmergenciaReaccion[];
  cargando: boolean;
  cargandoMas: boolean;
  cursor: string | null;
  onMas: () => void;
  error: Error | null;
  reintentar: () => void;
  desactualizada: boolean;
  actualizadoEn: Date | null;
}

export function ListaCasos({
  items,
  cargando,
  cargandoMas,
  cursor,
  onMas,
  error,
  reintentar,
  desactualizada,
  actualizadoEn,
}: ListaCasosProps) {
  const { usuario } = useSession();
  const sujetoId = usuario?.id ?? '';

  if (error instanceof ErrorSinAccesoEmergencias || error instanceof ErrorEmergenciaNoDisponible)
    return <Alert variant="danger">No tienes acceso a la bandeja de emergencias.</Alert>;

  if (error && !items.length && !cargando)
    return (
      <Card variant="outlined">
        <BloqueError mensaje={error.message} onReintentar={reintentar} />
      </Card>
    );

  const columnas: Column<EmergenciaReaccion>[] = [
    {
      key: 'estado',
      header: 'Estado',
      cell: (caso) => <EstadoEmergenciaBadge estado={caso.estado} />,
    },
    {
      key: 'origen',
      header: 'Origen',
      cell: (caso) => <OrigenEmergenciaBadge origen={caso.origen} />,
    },
    {
      key: 'responsable',
      header: 'Responsable',
      cell: (caso) => <ResponsableBadge caso={caso} sujetoId={sujetoId} />,
    },
    {
      key: 'activada',
      header: 'Activada',
      cell: (caso) => (
        <time dateTime={caso.activada_en} title={formatearFechaHora(caso.activada_en)}>
          {formatearRelativo(caso.activada_en)}
        </time>
      ),
    },
    {
      key: 'acciones',
      header: 'Acciones',
      align: 'right',
      cell: (caso) => (
        <Link
          to="/emergencias/$id"
          params={{ id: caso.id }}
          aria-label={`Detalles de la emergencia activada ${formatearFechaHora(caso.activada_en)}`}
          style={{ color: 'var(--ui-color-primary)', textDecoration: 'underline' }}
        >
          Detalles
        </Link>
      ),
    },
  ];

  return (
    <Stack gap={2}>
      <BannerActualizacion desactualizada={desactualizada} actualizadoEn={actualizadoEn} />
      <Table
        aria-label="Emergencias activas"
        columns={columnas}
        data={items}
        rowKey={(caso) => caso.id}
        loading={cargando}
        emptyState={
          <EmptyState
            size="sm"
            icon={<ShieldCheck size={32} aria-hidden="true" />}
            title="No hay emergencias activas."
          />
        }
      />
      {error && items.length > 0 && <Alert variant="danger">{error.message}</Alert>}
      {cursor && (
        <Button variant="outline" onClick={onMas} disabled={cargandoMas}>
          {cargandoMas ? 'Cargando...' : 'Cargar más'}
        </Button>
      )}
    </Stack>
  );
}
