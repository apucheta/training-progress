import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-load-error',
  template: `
    <p class="error" role="alert">{{ message() }}</p>
    <button type="button" class="secondary" (click)="retry.emit()">Reintentar</button>
  `,
  styles: `
    :host {
      display: block;
      margin-bottom: 16px;
    }
    p {
      margin: 0 0 8px;
    }
  `,
})
export class LoadError {
  readonly message = input.required<string>();
  readonly retry = output<void>();
}
