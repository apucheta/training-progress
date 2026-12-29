import { Component, input, signal } from '@angular/core';
import { EyeToggle } from '../../shared/eye-toggle';

@Component({
  selector: 'app-check-in-photo',
  imports: [EyeToggle],
  template: `
    @if (isVisible()) {
      <img [src]="url()" [alt]="'Foto de progreso del ' + date()" />
    }
    <app-eye-toggle [label]="'la foto del ' + date()" [(isVisible)]="isVisible" />
  `,
  styles: `
    :host {
      display: block;
      position: relative;
      aspect-ratio: 3 / 4;
      background: var(--line);
    }
    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  `,
})
export class CheckInPhoto {
  readonly url = input.required<string>();
  readonly date = input.required<string>();
  protected readonly isVisible = signal(false);
}
