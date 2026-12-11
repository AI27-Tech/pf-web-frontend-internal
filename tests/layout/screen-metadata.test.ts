import { describe, expect, it } from 'vitest';

import {
  buildScreenTitle,
  resolveScreenIdentity,
  resolveScreenTitle,
} from '@/lib/navigation/screenMetadata';

describe('screenMetadata · título del documento', () => {
  it('antepone el título propio al sufijo institucional', () => {
    expect(buildScreenTitle('Viajes')).toBe('Viajes · AI27 · Panel interno');
  });

  it.each([
    ['/login', 'Iniciar sesión'],
    ['/two-factor', 'Verificación en dos pasos'],
    ['/monitoreo/dashboard', 'Dashboard de Monitoreo'],
    ['/jefe-operativo/panel', 'Pendientes'],
    ['/solicitudes', 'Solicitudes'],
    ['/viajes/', 'Viajes'],
    ['/viajes/crear', 'Crear viaje por Operación'],
    ['/roster', 'Roster de unidades'],
    ['/conversaciones', 'Conversaciones'],
    ['/emergencias', 'Emergencias'],
    ['/catalogos', 'Catálogos'],
    ['/reportes', 'Reportes'],
    ['/administracion', 'Administración'],
  ])('resuelve la ruta estática %s', (path, expected) => {
    expect(resolveScreenTitle(path)).toBe(expected);
  });

  it.each([
    ['/viajes/VJ-1001', 'Detalle del viaje: VJ-1001'],
    ['/viajes/VJ-1001/ficha', 'Ficha técnica del viaje: VJ-1001'],
    ['/viajes/VJ-1001/historico', 'Histórico del viaje: VJ-1001'],
    ['/viajes/VJ-1001/expediente', 'Expediente del viaje: VJ-1001'],
    ['/emergencias/EM-7', 'Detalle de la emergencia: EM-7'],
    ['/emergencias/EM-7/bitacora', 'Bitácora de la emergencia: EM-7'],
  ])('resuelve la ruta dinámica %s', (path, expected) => {
    expect(resolveScreenTitle(path)).toBe(expected);
  });

  it('distingue el detalle de una solicitud por su parámetro id', () => {
    expect(resolveScreenTitle('/solicitudes', { id: 'SOL-9' })).toBe('Solicitud SOL-9');
  });

  it('decodifica el identificador dinámico de forma segura', () => {
    expect(resolveScreenTitle('/viajes/VJ%201001')).toBe('Detalle del viaje: VJ 1001');
    expect(resolveScreenTitle('/viajes/VJ%ZZ')).toBe('Detalle del viaje: VJ%ZZ');
  });

  it('usa el título institucional cuando la ruta no está registrada', () => {
    expect(buildScreenTitle(resolveScreenTitle('/ruta-inexistente'))).toBe('AI27 · Panel interno');
  });
});

describe('screenMetadata · identidad de pantalla', () => {
  it.each([
    ['/viajes/', {}, '/viajes'],
    ['/conversaciones', { conversacion: 'CNV-1' }, '/conversaciones'],
    ['/administracion', { seccion: 'organizaciones' }, '/administracion'],
    ['/solicitudes', { vista: 'conversaciones' }, '/solicitudes'],
    ['/solicitudes', { id: 'SOL-9' }, '/solicitudes?id=SOL-9'],
    ['/solicitudes', { id: 'SOL-9', vista: 'conversaciones' }, '/solicitudes?id=SOL-9'],
    ['/solicitudes', { id: '   ' }, '/solicitudes'],
  ])('resuelve la identidad de %s con %o', (path, search, expected) => {
    expect(resolveScreenIdentity(path, search)).toBe(expected);
  });
});
