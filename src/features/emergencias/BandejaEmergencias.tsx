import { useEffect } from 'react';
import { Link } from '@tanstack/react-router';
import { Alert, Badge, Inline, PageHeader, Stack } from '@ai27-tech/ui';
import { useSession } from '@/context/SessionContext';
import { ETIQUETAS_ROL } from '@/lib/etiquetasRol';
import { buildScreenTitle } from '@/lib/navigation/screenMetadata';
import { EstadisticasBandeja } from './EstadisticasBandeja';
import { ListaCasos } from './ListaCasos';
import { useBandejaEmergencias } from './useBandejaEmergencias';

/**
 * Bandeja de emergencias de Reacción. Lista los casos activos; abrir uno lleva a su
 * detalle en `/emergencias/$id`.
 */
export function BandejaEmergencias() {
  const { usuario } = useSession();
  const bandeja = useBandejaEmergencias();
  const sujetoId = usuario?.id ?? '';

  // Los casos cerrados no se muestran aunque el servidor los envíe (Property 7).
  const visibles = bandeja.items.filter((item) => item.estado !== 'cerrada');
  const hayMas = bandeja.cursor !== null;

  // Casos que el usuario tiene reclamados y siguen en atención.
  const propios = visibles.filter(
    (caso) => caso.estado === 'en_atencion' && caso.reclamo_activo?.responsable_id === sujetoId,
  );
  const abiertas = visibles.filter((caso) => caso.estado === 'abierta').length;

  // El título de la pestaña del navegador avisa de casos abiertos aunque no se esté mirando.
  // No se restaura el título anterior al salir: la pantalla destino ya escribe el suyo.
  useEffect(() => {
    const titulo = buildScreenTitle('Emergencias');
    document.title = abiertas > 0 ? `(${abiertas}${hayMas ? '+' : ''}) ${titulo}` : titulo;
  }, [abiertas, hayMas]);

  return (
    <Stack gap={4}>
      <PageHeader
        title={
          <Inline gap={2} align="center" wrap>
            <span>Bandeja de Emergencias</span>
            {usuario && (
              <Badge variant="primary" appearance="outline">
                {ETIQUETAS_ROL[usuario.rol]}
              </Badge>
            )}
          </Inline>
        }
        description="Casos activos de Reacción. Abre uno para ver su detalle y actuar."
      />
      {propios.length > 0 && (
        <Alert variant="info" title={`Tienes ${propios.length} en atención`}>
          <Link to="/emergencias/$id" params={{ id: propios[0]!.id }}>
            Abrir {propios.length === 1 ? 'la emergencia' : 'la más antigua'}
          </Link>
        </Alert>
      )}
      <EstadisticasBandeja items={visibles} cargando={bandeja.cargando} hayMas={hayMas} />
      <ListaCasos
        items={visibles}
        cargando={bandeja.cargando}
        cargandoMas={bandeja.cargandoMas}
        cursor={bandeja.cursor}
        onMas={() => void bandeja.cargarMas()}
        error={bandeja.error}
        reintentar={() => void bandeja.reintentar()}
        desactualizada={bandeja.desactualizada}
        actualizadoEn={bandeja.actualizadoEn}
      />
    </Stack>
  );
}
