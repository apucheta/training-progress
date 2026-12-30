import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { form, FormField, FormRoot, max, min, required, validate } from '@angular/forms/signals';
import { formatWeight } from '../../domain/format-weight';
import { HEIGHT_LIMITS_CM, Profile } from '../../domain/models';
import { ProfileRepository } from '../../domain/repositories';
import { healthyRange } from '../../domain/weight-goal';
import { errorMessage } from '../../shared/error-message';
import { FieldError } from '../../shared/field-error';
import { focusFirstError } from '../../shared/focus';
import { weightLimits } from '../../shared/weight-rules';

interface ProfileFormValue {
  heightCm: number | null;
  minKg: number | null;
  maxKg: number | null;
}

@Component({
  selector: 'app-profile-form',
  imports: [FieldError, FormField, FormRoot],
  template: `
    <form class="block" [formRoot]="profileForm" (input)="edited.emit()">
      <div>
        <label
          >Altura (cm)
          <input
            type="number"
            step="1"
            inputmode="numeric"
            placeholder="175"
            data-testid="height"
            [formField]="profileForm.heightCm"
        /></label>
        <app-field-error [field]="profileForm.heightCm" />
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
          El rango se calcula con el IMC para personas adultas, que no distingue entre grasa y masa
          muscular. Estos campos permiten cargar el rango indicado por un profesional.
        </p>
        <div class="inline">
          <div>
            <label
              >Desde (kg)
              <input
                type="number"
                step="0.1"
                inputmode="decimal"
                data-testid="range-min"
                [formField]="profileForm.minKg"
            /></label>
            <app-field-error [field]="profileForm.minKg" />
          </div>
          <div>
            <label
              >Hasta (kg)
              <input
                type="number"
                step="0.1"
                inputmode="decimal"
                data-testid="range-max"
                [formField]="profileForm.maxKg"
            /></label>
            <app-field-error [field]="profileForm.maxKg" />
          </div>
        </div>
      </details>
      @if (error(); as message) {
        <p class="error" role="alert">{{ message }}</p>
      }
      <div class="actions">
        <button type="submit" [disabled]="profileForm().submitting()">
          {{ profileForm().submitting() ? 'Guardando…' : 'Guardar perfil' }}
        </button>
      </div>
    </form>
  `,
  styles: `
    p {
      margin: 0;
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
export class ProfileForm {
  readonly profile = input.required<Profile | null>();
  readonly saved = output<void>();
  readonly edited = output<void>();

  private readonly profiles = inject(ProfileRepository);
  protected readonly error = signal('');
  protected readonly formatWeight = formatWeight;

  private readonly value = linkedSignal<ProfileFormValue>(() => {
    const profile = this.profile();
    return {
      heightCm: profile?.heightCm ?? null,
      minKg: profile?.customRange?.minKg ?? null,
      maxKg: profile?.customRange?.maxKg ?? null,
    };
  });

  protected readonly profileForm = form(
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
    },
    { submission: { action: () => this.save(), onInvalid: focusFirstError } },
  );

  protected readonly range = computed(() =>
    this.profileForm().valid() ? healthyRange(this.typedProfile()) : null,
  );

  private typedProfile(): Profile {
    const { heightCm, minKg, maxKg } = this.value();
    return {
      heightCm: Math.round(heightCm!),
      customRange: minKg !== null && maxKg !== null ? { minKg, maxKg } : null,
    };
  }

  private async save(): Promise<void> {
    this.error.set('');
    try {
      await this.profiles.save(this.typedProfile());
      this.saved.emit();
    } catch (cause) {
      this.error.set(errorMessage(cause));
    }
  }
}
