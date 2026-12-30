import { Component, inject, signal } from '@angular/core';
import { email, form, FormField, FormRoot, required } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { AuthGateway } from '../../domain/repositories';
import { errorMessage } from '../../shared/error-message';
import { FieldError } from '../../shared/field-error';
import { focusFirstError } from '../../shared/focus';

@Component({
  selector: 'app-login-page',
  imports: [FieldError, FormField, FormRoot],
  template: `
    <h1>Mi progreso</h1>
    <form class="block" [formRoot]="credentials">
      <label
        >Email <input type="email" autocomplete="username" [formField]="credentials.email"
      /></label>
      <app-field-error [field]="credentials.email" />
      <label
        >Contraseña
        <input type="password" autocomplete="current-password" [formField]="credentials.password"
      /></label>
      <app-field-error [field]="credentials.password" />
      @if (error(); as message) {
        <p class="error" role="alert">{{ message }}</p>
      }
      <button type="submit" [disabled]="credentials().submitting()">
        {{ credentials().submitting() ? 'Ingresando…' : 'Ingresar' }}
      </button>
    </form>
  `,
  styles: `
    form {
      max-width: 26rem;
    }
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthGateway);
  private readonly router = inject(Router);
  protected readonly error = signal('');

  protected readonly credentials = form(
    signal({ email: '', password: '' }),
    (path) => {
      required(path.email, { message: 'Falta el email' });
      email(path.email, { message: 'El email no es correcto' });
      required(path.password, { message: 'Falta la contraseña' });
    },
    { submission: { action: () => this.signIn(), onInvalid: focusFirstError } },
  );

  private async signIn(): Promise<void> {
    this.error.set('');
    try {
      const { email, password } = this.credentials().value();
      await this.auth.signIn(email, password);
      await this.router.navigateByUrl('/');
    } catch (cause) {
      this.error.set(errorMessage(cause));
    }
  }
}
