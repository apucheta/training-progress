import { throwOnError } from './supabase-client';

describe('throwOnError', () => {
  it('explains wrong credentials in Spanish', () => {
    expect(() => throwOnError({ error: { message: 'Invalid login credentials' } })).toThrow(
      'El email o la contraseña no son correctos.',
    );
  });

  it('explains a missing connection in Spanish', () => {
    expect(() => throwOnError({ error: { message: 'TypeError: Failed to fetch' } })).toThrow(
      'No se pudo conectar',
    );
  });

  it('keeps the detail of any other error', () => {
    expect(() => throwOnError({ error: { message: 'permission denied' } })).toThrow(
      'No se pudo completar: permission denied',
    );
  });
});
