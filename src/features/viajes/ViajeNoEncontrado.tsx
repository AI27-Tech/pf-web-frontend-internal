import type { ReactNode } from 'react';
import { NoEncontrado, TarjetaEstado } from '@/components/estados';

/**
 * 404 de un viaje: no existe o queda fuera del alcance. No sugiere un permiso faltante ni
 * ofrece reintentar (Requirement T2.2). `accion` es la salida propia de la pantalla.
 */
export function ViajeNoEncontrado({ accion }: { readonly accion?: ReactNode }) {
  return (
    <TarjetaEstado>
      <NoEncontrado
        titulo="Viaje no encontrado"
        descripcion="Revisa el identificador o vuelve a la lista de viajes."
        accion={accion}
      />
    </TarjetaEstado>
  );
}
