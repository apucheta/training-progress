import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AppIcon, iconUrl } from './core/app-icon';
import { isBackendConfigured } from './data/backend';
import { AuthGateway } from './domain/repositories';
import { errorMessage } from './shared/error-message';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    @if (isConfigured) {
      @if (user()) {
        <header class="bar">
          <img [src]="icon()" alt="" width="28" height="28" />
          <strong>Mi progreso</strong>
          <a routerLink="/settings" routerLinkActive="active" ariaCurrentWhenActive="page"
            >Ajustes</a
          >
          <button type="button" class="quiet" (click)="signOut()">Salir</button>
        </header>
        <nav aria-label="Principal">
          <a
            routerLink="/"
            routerLinkActive="active"
            ariaCurrentWhenActive="page"
            [routerLinkActiveOptions]="{ exact: true }"
            >Peso</a
          >
          <a routerLink="/check-ins" routerLinkActive="active" ariaCurrentWhenActive="page"
            >Fotos</a
          >
          <a routerLink="/training" routerLinkActive="active" ariaCurrentWhenActive="page"
            >Entrenamientos</a
          >
        </nav>
      }
      <main>
        @if (error(); as message) {
          <p class="error" role="alert">{{ message }}</p>
        }
        @if (!isReady()) {
          <p class="muted">Conectando…</p>
        }
        <router-outlet />
      </main>
    } @else {
      <main>
        <h1>Falta configurar Supabase</h1>
        <p>
          Completar <code>src/app/config/supabase.config.ts</code> con los pasos del README o
          ejecutar <code>npm run start:demo</code>.
        </p>
      </main>
    }
  `,
  styles: `
    .bar {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 16px 4px;
    }
    .bar img {
      border-radius: 7px;
    }
    .bar strong {
      flex: 1;
    }
    .bar a {
      padding: 10px 4px;
      color: var(--text-muted);
    }
    .bar a.active {
      color: var(--text);
      font-weight: 600;
    }
    nav {
      display: flex;
      gap: 4px;
      padding: 0 12px;
      border-bottom: 1px solid var(--line);
      position: sticky;
      top: 0;
      z-index: 2;
      background: var(--page);
    }
    nav a {
      flex: 1;
      padding: 12px 4px;
      text-align: center;
      color: var(--text-muted);
      text-decoration: none;
      border-bottom: 3px solid transparent;
    }
    nav a.active {
      color: var(--text);
      font-weight: 600;
      border-color: var(--accent);
    }
    .bar,
    nav,
    main {
      max-width: 760px;
      margin-inline: auto;
    }
    main {
      padding: 20px 16px 48px;
    }
  `,
})
export class App {
  protected readonly isConfigured = isBackendConfigured;
  private readonly auth = isBackendConfigured ? inject(AuthGateway) : null;
  private readonly router = inject(Router);

  private readonly appIcon = inject(AppIcon);
  protected readonly icon = computed(() => iconUrl(this.appIcon.current()));
  protected readonly user = computed(() => this.auth?.user() ?? null);
  protected readonly error = signal('');
  protected readonly isReady = signal(false);
  private wasSignedIn = false;

  constructor() {
    void this.auth?.ready.finally(() => this.isReady.set(true));
    effect(() => {
      const isSignedIn = this.user() !== null;
      if (this.wasSignedIn && !isSignedIn) void this.router.navigateByUrl('/login');
      this.wasSignedIn = isSignedIn;
    });
  }

  protected async signOut(): Promise<void> {
    this.error.set('');
    try {
      await this.auth?.signOut();
    } catch (cause) {
      this.error.set(errorMessage(cause));
    }
  }
}
