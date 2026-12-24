import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { form, FormField, FormRoot, required, validate } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { formatWeight } from '../../domain/format-weight';
import { today } from '../../domain/local-date';
import { WeightRange } from '../../domain/models';
import { WeightGoalRepository } from '../../domain/repositories';
import { nearestHealthyWeight, roundWeight } from '../../domain/weight-goal';
import { errorMessage } from '../../shared/error-message';
import { FieldError } from '../../shared/field-error';
import { weightLimits } from '../../shared/weight-rules';

@Component({
  selector: 'app-goal-form',
  imports: [FieldError, FormField, FormRoot, RouterLink],
  template: `
    <form class="card" [formRoot]="goalForm">
      <h2 #title tabindex="-1">Peso objetivo</h2>
      @if (range(); as range) {
        <p>
          Rango saludable:
          <strong>{{ formatWeight(range.minKg) }} a {{ formatWeight(range.maxKg) }} kg</strong>
        </p>
      } @else {
        <p class="muted">
          Con tu altura en <a routerLink="/settings">Ajustes</a>, la app calcula tu rango saludable
          y sugiere un peso.
        </p>
      }
      <div>
        <label
          >Peso objetivo (kg)
          <input
            type="number"
            step="0.1"
            inputmode="decimal"
            data-testid="target"
            [formField]="goalForm.targetKg"
        /></label>
        <app-field-error [field]="goalForm.targetKg" />
      </div>
      @if (suggestion(); as suggestion) {
        <button type="button" class="secondary" (click)="useSuggestion(suggestion)">
          Usar el peso sugerido: {{ formatWeight(suggestion) }} kg
        </button>
      }
      @if (isOutsideRange()) {
        <p class="muted" role="status">Ese peso queda fuera de tu rango saludable.</p>
      }
      @if (error(); as message) {
        <p class="error" role="alert">{{ message }}</p>
      }
      <div class="actions">
        <button type="submit" [disabled]="goalForm().submitting()">Guardar objetivo</button>
        <button type="button" class="quiet" (click)="cancelled.emit()">Cancelar</button>
      </div>
    </form>
  `,
  styles: `
    h2,
    p {
      margin: 0;
    }
    h2 {
      scroll-margin-top: 80px;
    }
  `,
})
export class GoalForm {
  readonly currentKg = input.required<number>();
  readonly range = input<WeightRange | null>(null);
  readonly activeTargetKg = input<number | null>(null);
  readonly proposedKg = input<number | null>(null);
  readonly saved = output<void>();
  readonly cancelled = output<void>();

  private readonly goals = inject(WeightGoalRepository);
  protected readonly error = signal('');
  protected readonly formatWeight = formatWeight;

  private readonly value = linkedSignal(() => ({
    targetKg: this.activeTargetKg() ?? this.proposedKg(),
  }));

  protected readonly goalForm = form(
    this.value,
    (path) => {
      required(path.targetKg, { message: 'Falta el peso objetivo' });
      weightLimits(path.targetKg);
      validate(path.targetKg, ({ value }) => {
        const targetKg = value();
        if (targetKg === null || targetKg === this.activeTargetKg()) return undefined;
        return roundWeight(targetKg) === roundWeight(this.currentKg())
          ? { kind: 'current', message: 'Ese ya es tu peso actual' }
          : undefined;
      });
    },
    { submission: { action: () => this.save() } },
  );

  protected readonly suggestion = computed(() => {
    const range = this.range();
    const suggestion = range && nearestHealthyWeight(this.currentKg(), range);
    return suggestion === this.value().targetKg ? null : suggestion;
  });
  protected readonly isOutsideRange = computed(() => {
    const range = this.range();
    const target = this.goalForm.targetKg;
    const targetKg = target().value();
    return (
      range !== null &&
      targetKg !== null &&
      target().valid() &&
      nearestHealthyWeight(targetKg, range) !== null
    );
  });

  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');

  constructor() {
    afterNextRender(() => {
      const title = this.title().nativeElement;
      title.focus({ preventScroll: true });
      title.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
    });
  }

  protected useSuggestion(targetKg: number): void {
    this.goalForm.targetKg().value.set(targetKg);
  }

  private async save(): Promise<void> {
    this.error.set('');
    const targetKg = this.value().targetKg!;
    try {
      if (targetKg !== this.activeTargetKg()) {
        await this.goals.add({
          startedOn: today(),
          startKg: this.currentKg(),
          targetKg: roundWeight(targetKg),
        });
      }
      this.saved.emit();
    } catch (cause) {
      this.error.set(errorMessage(cause));
    }
  }
}
