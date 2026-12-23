import { TestBed } from '@angular/core/testing';
import { SupabaseAuthGateway } from './supabase-auth.gateway';
import { SUPABASE_CLIENT } from './supabase-client';

describe('SupabaseAuthGateway sign out', () => {
  const session = { user: { id: 'user-1', email: 'boxer@example.test' } };

  const setup = async (sessionAfterSignOut: typeof session | null) => {
    const getSession = vi.fn().mockResolvedValueOnce({ data: { session } });
    getSession.mockResolvedValue({ data: { session: sessionAfterSignOut } });
    const auth = {
      getSession,
      onAuthStateChange: vi.fn(),
      signOut: vi.fn().mockResolvedValue({ error: { message: 'Failed to fetch' } }),
    };
    TestBed.configureTestingModule({
      providers: [SupabaseAuthGateway, { provide: SUPABASE_CLIENT, useValue: { auth } }],
    });
    const gateway = TestBed.inject(SupabaseAuthGateway);
    await gateway.ready;
    return gateway;
  };

  it('succeeds offline when the local session was cleared', async () => {
    const gateway = await setup(null);
    await gateway.signOut();
    expect(gateway.user()).toBeNull();
  });

  it('reports the error when the session is still active', async () => {
    const gateway = await setup(session);
    await expect(gateway.signOut()).rejects.toThrow('No se pudo conectar');
    expect(gateway.user()).not.toBeNull();
  });
});
