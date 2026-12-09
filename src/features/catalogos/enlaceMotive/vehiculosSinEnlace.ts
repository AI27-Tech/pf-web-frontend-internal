import type { Vehiculo } from '@/lib/contracts/catalogos';
import type { EnlaceMotive } from '@/lib/contracts/enlacesMotive';

/** Vehículos `activa` del catálogo cuyo `id` no figura en un enlace vigente (D-5). */
export function vehiculosSinEnlace(
  vehiculos: readonly Vehiculo[],
  enlacesVigentes: readonly EnlaceMotive[],
): Vehiculo[] {
  const enlazados = new Set(enlacesVigentes.map((e) => e.vehiculo_id));
  return vehiculos.filter((v) => v.estado === 'activa' && !enlazados.has(v.id));
}
