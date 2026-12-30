import type { ReactNode } from 'react';
import { Search } from 'lucide-react';
import { Input, Select, type SelectOption } from '@ai27-tech/ui';
import { nombreEstado } from '@/features/viajes/detalle/seguimiento';
import { esTerminal } from '@/lib/contracts/viajeDetalle';
import { ESTADOS_VIAJE, EstadoViaje } from '@/lib/contracts/viajes';
import { type FiltrosViajes, type Periodo } from './filtrosViajes';

const OPCION_TODOS: SelectOption = { value: '', label: 'Todos' };

const OPCIONES_PERIODO: SelectOption[] = [
  OPCION_TODOS,
  { value: 'hoy', label: 'Hoy' },
  { value: 'semana', label: 'Esta semana' },
  { value: 'mes', label: 'Este mes' },
];

/**
 * Estados que puede traer el reporte. Con `en_curso=true` el bff solo devuelve viajes no
 * terminales (bff.yaml `reporteViajes`), así que CERRADO y CANCELADO_POR_CLIENTE no se ofrecen.
 * `PATRULLA_EN_CAMINO` es inalcanzable en V1 (paquete de estados generado): tampoco.
 */
const ESTADOS_FILTRABLES = ESTADOS_VIAJE.filter(
  (estado) => estado !== EstadoViaje.PatrullaEnCamino && !esTerminal(estado),
);

const OPCIONES_ESTADO: SelectOption[] = [
  OPCION_TODOS,
  ...ESTADOS_FILTRABLES.map((estado) => ({ value: estado, label: nombreEstado(estado) })),
];

function aPeriodo(valor: string): Periodo {
  return valor === 'hoy' || valor === 'semana' || valor === 'mes' ? valor : 'todos';
}

export interface FiltrosDashboardProps {
  readonly filtros: FiltrosViajes;
  readonly onChange: (filtros: FiltrosViajes) => void;
}

function CampoEnLinea({
  id,
  etiqueta,
  children,
}: {
  readonly id: string;
  readonly etiqueta: string;
  readonly children: ReactNode;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flex: 1,
        minWidth: 0,
        alignItems: 'center',
        gap: 'var(--ui-space-2)',
      }}
    >
      <label
        htmlFor={id}
        className="ui-text-body-sm"
        style={{ whiteSpace: 'nowrap', color: 'var(--ui-color-text)' }}
      >
        {etiqueta}:
      </label>
      <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
    </div>
  );
}

export function FiltrosDashboard({ filtros, onChange }: FiltrosDashboardProps) {
  return (
    <div style={{ display: 'grid', gap: 'var(--ui-space-3)' }}>
      <div className="filtro-busqueda">
        <Input
          type="search"
          aria-label="Buscar viaje"
          placeholder="Buscar viaje"
          startAdornment={<Search size={16} aria-hidden="true" />}
          value={filtros.busqueda}
          onChange={(evento) => onChange({ ...filtros, busqueda: evento.target.value })}
        />
      </div>
      <div style={{ display: 'flex', gap: 'var(--ui-space-3)' }}>
        <CampoEnLinea id="filtro-estado" etiqueta="Estado">
          <Select
            id="filtro-estado"
            options={OPCIONES_ESTADO}
            value={filtros.estado}
            onChange={(valor) => onChange({ ...filtros, estado: String(valor) })}
          />
        </CampoEnLinea>
        <CampoEnLinea id="filtro-creado" etiqueta="Creado">
          <Select
            id="filtro-creado"
            options={OPCIONES_PERIODO}
            value={filtros.periodo === 'todos' ? '' : filtros.periodo}
            onChange={(valor) => onChange({ ...filtros, periodo: aPeriodo(String(valor)) })}
          />
        </CampoEnLinea>
      </div>
    </div>
  );
}
