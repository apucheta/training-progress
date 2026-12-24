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
import { form, FormField, FormRoot, max, min, required, validate } from '@angular/forms/signals';
import { formatWeight } from '../../domain/format-weight';
import { today } from '../../domain/local-date';
import { HEIGHT_LIMITS_CM, Profile } from '../../domain/models';
import { ProfileRepository, WeightGoalRepository } from '../../domain/repositories';
import { healthyRange, nearestHealthyWeight, roundWeight } from '../../domain/weight-goal';
import { errorMessage } from '../../shared/error-message';
import { FieldError } from '../../shared/field-error';
import { weightLimits } from '../../shared/weight-rules';

interface GoalFormValue {
  heightCm: number | null;
  minKg: number | null;
  maxKg: number | null;
  targetKg: number | null;
}

@Component({
  selector: 'app-goal-form',
  imports: [FieldError, FormField, FormRoot],
  template: `
    <form class="card" [formRoot]="goalForm">
      <h2 #title tabindex="-1">Peso objetivo</h2>
      <div>
        <label
          >Altura (cm)
          <input
            type="number"
            step="1"
            inputmode="numeric"
            placeholder="175"
            [formField]="goalForm.heightCm"
        /></label>
        <app-field-error [field]="goalForm.heightCm" />
      </div>
      @if (range(); as range) {
        <p>
          Rango saludable:
          <strong>{{ formatWeight(range.minKg) }} a {{ formatWeight(range.maxKg) }} kg</strong>
        </p>
      }
      <details [open]="profile()?.customRange">
        <summary>Usar otro rango</summary>
        <p class="muted">
          El rango se calcula con el IMC, que no distingue entre grasa y masa muscular. Estos campos
          permiten cargar el rango indicado por un profesional.
        </p>
        <div class="inline">
          <div>
            <label
              >Desde (kg)
              <input type="number" step="0.1" inputmode="decimal" [formField]="goalForm.minKg"
            /></label>
            <app-field-error [field]="goalForm.minKg" />
          </div>
          <div>
            <label
              >Hasta (kg)
              <input type="number" step="0.1" inputmode="decimal" [formField]="goalForm.maxKg"
            /></label>
            <app-field-error [field]="goalForm.maxKg" />
          </div>
        </div>
      </details>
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
        @if (isTargetOptional()) {
          <small class="muted">Sin este dato se guardan solo la altura y el rango.</small>
        }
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
    summary {
      min-height: 44px;
      align-content: center;
      cursor: pointer;
    }
    details p {
      margin-bottom: 12px;
    }
  `,
})
export class GoalForm {
  readonly currentKg = input.required<number>();
  readonly profile = input<Profile | null>(null);
  readonly activeTargetKg = input<number | null>(null);
  readonly proposedKg = input<number | null>(null);
  readonly isTargetOptional = input(false);
  readonly saved = output<void>();
  readonly cancelled = output<void>();

  private readonly profiles = inject(ProfileRepository);
  private readonly goals = inject(WeightGoalRepository);
  protected readonly error = signal('');
  protected readonly formatWeight = formatWeight;

  private readonly value = linkedSignal<GoalFormValue>(() => ({
    heightCm: this.profile()?.heightCm ?? null,
    minKg: this.profile()?.customRange?.minKg ?? null,
    maxKg: this.profile()?.customRange?.maxKg ?? null,
    targetKg: this.activeTargetKg() ?? this.proposedKg(),
  }));

  protected readonly goalForm = form(
    this.value,
    (path) => {
      required(path.heightCm, { message: 'Falta la altura' });
      min(path.heightCm, HEIGHT_LIMITS_CM.min, {
        message: `La altura va en cm, desde ${HEIGHT_LIMITS_CM.min}`,
      });
      max(path.heightCm, HEIGHT_LIMITS_CM.max, {
        message: `No puede ser mayor que ${HEIGHT_LIMITS_CM.max} cm`,
      });
      weightLimits(path.minKg);
      weightLimits(path.maxKg);
      validate(path.minKg, ({ value, valueOf }) =>
        value() === null && valueOf(path.maxKg) !== null
          ? { kind: 'incomplete', message: 'Falta el peso desde' }
          : undefined,
      );
      validate(path.maxKg, ({ value, valueOf }) => {
        const minKg = valueOf(path.minKg);
        const maxKg = value();
        if (minKg === null) return undefined;
        if (maxKg === null) return { kind: 'incomplete', message: 'Falta el peso hasta' };
        return maxKg <= minKg
          ? { kind: 'order', message: 'Tiene que ser mayor que el peso desde' }
          : undefined;
      });
      required(path.targetKg, {
        message: 'Falta el peso objetivo',
        when: () => !this.isTargetOptional(),
      });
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

  protected readonly range = computed(() => {
    const isValid = [this.goalForm.heightCm, this.goalForm.minKg, this.goalForm.maxKg].every(
      (field) => field().valid(),
    );
    return isValid ? healthyRange(this.typedProfile()) : null;
  });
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

  private typedProfile(): Profile {
    const { heightCm, minKg, maxKg } = this.value();
    return {
      heightCm: Math.round(heightCm!),
      customRange: minKg !== null && maxKg !== null ? { minKg, maxKg } : null,
    };
  }

  private async save(): Promise<void> {
    this.error.set('');
    const targetKg = this.value().targetKg;
    try {
      await this.profiles.save(this.typedProfile());
      if (targetKg !== null && targetKg !== this.activeTargetKg()) {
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
