import { Component, input, model } from '@angular/core';

@Component({
  selector: 'app-eye-toggle',
  template: `
    <button
      type="button"
      [class.cover]="!isVisible()"
      [attr.aria-label]="(isVisible() ? 'Ocultar ' : 'Mostrar ') + label()"
      (click)="isVisible.set(!isVisible())"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
        @if (isVisible()) {
          <path d="M4 20 20 4" />
        }
      </svg>
      @if (!isVisible()) {
        <span>Tocar para ver</span>
      }
    </button>
  `,
  styles: `
    button {
      position: absolute;
      inset: 8px auto auto 8px;
      z-index: 1;
      display: grid;
      place-content: center;
      justify-items: center;
      gap: 8px;
      width: 48px;
      height: 48px;
      padding: 0;
      color: #fff;
      background: rgb(0 0 0 / 0.55);
      border-radius: 50%;
    }
    button.cover {
      inset: 0;
      width: 100%;
      height: 100%;
      color: var(--text-muted);
      background: var(--line);
      border-radius: 0;
      font-weight: 400;
    }
    button:focus-visible {
      outline-offset: -4px;
    }
    svg {
      width: 24px;
      height: 24px;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.8;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .cover svg {
      width: 44px;
      height: 44px;
    }
  `,
})
export class EyeToggle {
  readonly label = input.required<string>();
  readonly isVisible = model.required<boolean>();
}
