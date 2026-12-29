import { Component, computed, effect, input } from '@angular/core';

interface FieldStatus {
  touched(): boolean;
  errors(): readonly { message?: string }[];
  formFieldBindings(): readonly { element: HTMLElement }[];
}

let nextId = 0;

@Component({
  selector: 'app-field-error',
  template: `
    @if (message(); as text) {
      <small class="error" role="alert" [id]="id">{{ text }}</small>
    }
  `,
  styles: `
    :host:empty {
      display: none;
    }
  `,
})
export class FieldError {
  readonly field = input.required<() => FieldStatus>();
  protected readonly id = `field-error-${nextId++}`;
  protected readonly message = computed(() => {
    const status = this.field()();
    return status.touched() ? status.errors()[0]?.message : undefined;
  });

  constructor() {
    effect(() => {
      const isInvalid = this.message() !== undefined;
      for (const { element } of this.field()().formFieldBindings()) {
        if (isInvalid) {
          element.setAttribute('aria-invalid', 'true');
          element.setAttribute('aria-describedby', this.id);
        } else {
          element.removeAttribute('aria-invalid');
          element.removeAttribute('aria-describedby');
        }
      }
    });
  }
}
