import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { isBackendConfigured } from '../data/backend';
import { AuthGateway } from '../domain/repositories';

const redirectWhen =
  (shouldRedirect: (isSignedIn: boolean) => boolean, target: string): CanActivateFn =>
  async () => {
    if (!isBackendConfigured) return true;
    const auth = inject(AuthGateway);
    const router = inject(Router);
    await auth.ready;
    return shouldRedirect(auth.user() !== null) ? router.parseUrl(target) : true;
  };

export const signedInGuard = redirectWhen((isSignedIn) => !isSignedIn, '/login');
export const signedOutGuard = redirectWhen((isSignedIn) => isSignedIn, '/');
