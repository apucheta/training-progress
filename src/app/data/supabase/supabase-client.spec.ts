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

  it('hides the technical detail of any other error and keeps it as the cause', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = { message: 'permission denied' };
    expect(() => throwOnError({ error })).toThrow(
      expect.objectContaining({ message: 'No se pudo completar. Probar de nuevo.', cause: error }),
    );
    expect(log).toHaveBeenCalledWith(error);
    log.mockRestore();
  });
});
