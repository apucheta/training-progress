import { Component, computed, input } from '@angular/core';
import { formatWeight, formatWeightDistance } from '../domain/format-weight';
import { GoalStatus } from '../domain/weight-goal';

@Component({
  selector: 'app-goal-message',
  template: `
    <p role="status">
      <strong>{{ headline() }}</strong>
      <span class="muted">{{ detail() }}</span>
    </p>
  `,
  styles: `
    p {
      display: grid;
      margin: 0 0 12px;
    }
    strong {
      text-wrap: balance;
    }
  `,
})
export class GoalMessage {
  readonly status = input.required<GoalStatus>();

  protected readonly headline = computed(() => {
    const status = this.status();
    return status.kind === 'active'
      ? `Estas a ${formatWeightDistance(status.remainingKg)} kg de tu peso objetivo (${formatWeight(status.targetKg)} kg)`
      : `Llegaste a tu peso objetivo de ${formatWeight(status.targetKg)} kg`;
  });

  protected readonly detail = computed(() => {
    const status = this.status();
    if (status.kind === 'achieved') {
      if (status.nextTargetKg !== null) {
        return `Siguiente objetivo sugerido: ${formatWeight(status.nextTargetKg)} kg, rumbo a tu rango saludable.`;
      }
      return status.isInRange
        ? 'Estas en tu rango saludable. Ahora toca mantenerlo.'
        : 'Gran trabajo.';
    }
    if (status.closerByKg === null) return 'Cada registro cuenta.';
    if (status.closerByKg > 0) {
      return `Vas muy bien: avanzaste ${formatWeightDistance(status.closerByKg)} kg desde el registro anterior.`;
    }
    return 'Un solo registro dice poco. Lo que cuenta es la constancia.';
  });
}
