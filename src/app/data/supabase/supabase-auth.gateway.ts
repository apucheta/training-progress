import { inject, Injectable, signal } from '@angular/core';
import { Session } from '@supabase/supabase-js';
import { AuthUser } from '../../domain/models';
import { AuthGateway } from '../../domain/repositories';
import { SUPABASE_CLIENT, throwOnError } from './supabase-client';

const toUser = (session: Session | null): AuthUser | null =>
  session ? { id: session.user.id, email: session.user.email ?? '' } : null;

@Injectable()
export class SupabaseAuthGateway extends AuthGateway {
  private readonly client = inject(SUPABASE_CLIENT);
  private readonly currentUser = signal<AuthUser | null>(null, {
    equal: (a, b) => a?.id === b?.id && a?.email === b?.email,
  });

  readonly user = this.currentUser.asReadonly();
  readonly ready = this.client.auth
    .getSession()
    .then(({ data }) => this.currentUser.set(toUser(data.session)));

  constructor() {
    super();
    this.client.auth.onAuthStateChange((_event, session) => this.currentUser.set(toUser(session)));
  }

  async signIn(email: string, password: string): Promise<void> {
    const result = await this.client.auth.signInWithPassword({ email, password });
    throwOnError(result);
    this.currentUser.set(toUser(result.data.session));
  }

  async signOut(): Promise<void> {
    const result = await this.client.auth.signOut({ scope: 'local' });
    if (result.error) {
      const { data } = await this.client.auth.getSession();
      if (data.session) throwOnError(result);
    }
    this.currentUser.set(null);
  }
}
