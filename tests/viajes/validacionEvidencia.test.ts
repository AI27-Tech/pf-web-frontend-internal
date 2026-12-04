/**
 * Validaciones de defensa en profundidad de la evidencia: URL de descarga y archivo a subir.
 */
import { describe, expect, it } from 'vitest';
import { esUrlDescargaSegura } from '@/features/viajes/evidencia/urlDescarga';
import {
  TAMANO_MAXIMO_BYTES,
  TIPOS_PERMITIDOS,
  validarArchivoEvidencia,
} from '@/features/viajes/evidencia/validarArchivo';

describe('esUrlDescargaSegura (DEC-161)', () => {
  it.each(['https://almacen.test/descarga/A-1?firma=x', 'https://almacen.local/descarga/A-1'])(
    'acepta https (%s), también fuera de desarrollo',
    (url) => {
      expect(esUrlDescargaSegura(url, false)).toBe(true);
      expect(esUrlDescargaSegura(url, true)).toBe(true);
    },
  );

  it('rechaza http fuera de desarrollo', () => {
    expect(esUrlDescargaSegura('http://almacen.test/descarga/A-1', false)).toBe(false);
  });

  it('permite http en desarrollo', () => {
    expect(esUrlDescargaSegura('http://localhost:9000/descarga/A-1', true)).toBe(true);
  });

  it.each([
    ['javascript', 'javascript:alert(1)'],
    ['data', 'data:text/html,<script>alert(1)</script>'],
    ['blob', 'blob:https://almacen.test/uuid'],
    ['ruta relativa', '/descarga/A-1'],
    ['sin esquema', 'almacen.test/descarga/A-1'],
    ['vacía', ''],
  ])('rechaza %s, incluso en desarrollo', (_caso, url) => {
    expect(esUrlDescargaSegura(url, false)).toBe(false);
    expect(esUrlDescargaSegura(url, true)).toBe(false);
  });
});

describe('validarArchivoEvidencia', () => {
  const valido = { name: 'acta.pdf', type: 'application/pdf', size: 2048 };

  it('acepta un archivo permitido', () => {
    expect(validarArchivoEvidencia(valido)).toBeNull();
  });

  it.each(TIPOS_PERMITIDOS)('acepta el tipo %s', (type) => {
    expect(validarArchivoEvidencia({ ...valido, type })).toBeNull();
  });

  it('acepta exactamente el tamaño máximo', () => {
    expect(validarArchivoEvidencia({ ...valido, size: TAMANO_MAXIMO_BYTES })).toBeNull();
  });

  it('rechaza un archivo que supera el tamaño máximo', () => {
    expect(validarArchivoEvidencia({ ...valido, size: TAMANO_MAXIMO_BYTES + 1 })).toMatch(
      /tamaño máximo/,
    );
  });

  it('rechaza un archivo vacío (el contrato exige tamano_bytes >= 1)', () => {
    expect(validarArchivoEvidencia({ ...valido, size: 0 })).toMatch(/vacío/);
  });

  it('los tipos permitidos son los de DEC-161: JPG, PNG, WebP, HEIC y PDF', () => {
    expect([...TIPOS_PERMITIDOS].sort()).toEqual(
      ['application/pdf', 'image/heic', 'image/jpeg', 'image/png', 'image/webp'].sort(),
    );
    expect(TAMANO_MAXIMO_BYTES).toBe(10 * 1024 * 1024);
  });

  it.each(['application/x-msdownload', 'application/octet-stream', 'text/html', 'image/gif'])(
    'rechaza el tipo %s',
    (type) => {
      expect(validarArchivoEvidencia({ ...valido, type })).toMatch(/no está permitido/);
    },
  );

  it.each([
    { ...valido, name: '' },
    { ...valido, type: '' },
  ])('rechaza un archivo sin nombre o sin tipo', (archivo) => {
    expect(validarArchivoEvidencia(archivo)).toMatch(/nombre o el tipo/);
  });
});
