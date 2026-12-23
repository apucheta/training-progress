import { Component, computed, input } from '@angular/core';

interface FieldStatus {
  touched(): boolean;
  errors(): readonly { message?: string }[];
}

@Component({
  selector: 'app-field-error',
  template: `
    @if (message(); as text) {
      <small class="error" role="alert">{{ text }}</small>
    }
  `,
})
export class FieldError {
  readonly field = input.required<() => FieldStatus>();
  protected readonly message = computed(() => {
    const status = this.field()();
    return status.touched() ? status.errors()[0]?.message : undefined;
  });
}
