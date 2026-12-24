import { describe, expect, it } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import {
  recordRefreshFailure,
  refreshFailures,
  resetRefreshFailures,
  STALE_AFTER_FAILURES,
} from './refreshFailures';

describe('refreshFailures', () => {
  it('marca como desactualizado a partir de dos fallos seguidos', () => {
    expect(STALE_AFTER_FAILURES).toBe(2);
  });

  it('empieza en cero y suma por viaje', () => {
    const client = new QueryClient();
    expect(refreshFailures(client, 'VJ-1')).toBe(0);

    recordRefreshFailure(client, 'VJ-1');
    recordRefreshFailure(client, 'VJ-1');
    recordRefreshFailure(client, 'VJ-2');

    expect(refreshFailures(client, 'VJ-1')).toBe(2);
    expect(refreshFailures(client, 'VJ-2')).toBe(1);
  });

  it('se reinicia con una lectura exitosa', () => {
    const client = new QueryClient();
    recordRefreshFailure(client, 'VJ-1');
    recordRefreshFailure(client, 'VJ-1');

    resetRefreshFailures(client, 'VJ-1');

    expect(refreshFailures(client, 'VJ-1')).toBe(0);
  });

  it('no comparte la cuenta entre clientes de Query distintos', () => {
    const a = new QueryClient();
    const b = new QueryClient();
    recordRefreshFailure(a, 'VJ-1');

    expect(refreshFailures(b, 'VJ-1')).toBe(0);
  });
});
