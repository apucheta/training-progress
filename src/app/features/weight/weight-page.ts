import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { formatWeight, formatWeightChange } from '../../domain/format-weight';
import { formatLocalDate, today } from '../../domain/local-date';
import { WeightEntry } from '../../domain/models';
import {
  ProfileRepository,
  WeightGoalRepository,
  WeightRepository,
} from '../../domain/repositories';
import { achievedStages, goalStatus, healthyRange } from '../../domain/weight-goal';
import { pastOrToday } from '../../shared/date-rules';
import { errorMessage } from '../../shared/error-message';
import { followToday } from '../../shared/follow-today';
import { GoalMessage } from '../../shared/goal-message';
import { listResource } from '../../shared/list-resource';
import { FieldError } from '../../shared/field-error';
import { validWeight } from '../../shared/weight-rules';
import { GoalForm } from './goal-form';
import { WeightChartView } from './weight-chart';

const emptyForm = () => ({ measuredOn: today(), weightKg: null as number | null });

@Component({
  selector: 'app-weight-page',
  imports: [FieldError, FormField, FormRoot, GoalForm, GoalMessage, RouterLink, WeightChartView],
  template: `
    <h1>Peso</h1>
    @if (error() || loadError(); as message) {
      <p class="error" role="alert">{{ message }}</p>
    }
    @if (entries().length > 0) {
      <section class="card">
        <p class="headline">
          <strong>{{ formatWeight(entries()[0].weightKg) }} kg</strong>
          <span class="muted">{{ changeSinceStart() }}</span>
        </p>
        @if (status(); as status) {
          <app-goal-message [status]="status" />
          @if (nextTargetKg(); as nextKg) {
            <div class="actions proposal">
              <button type="button" [disabled]="isUpdatingGoal()" (click)="accept(nextKg)">
                Aceptar {{ formatWeight(nextKg) }} kg
              </button>
              <button type="button" class="secondary" (click)="isEditingGoal.set(true)">
                Elegir otro
              </button>
            </div>
          }
        }
        @if (needsHeight() && !isEditingGoal()) {
          <p class="muted">
            Falta tu altura en <a routerLink="/settings">Ajustes</a> para calcular tu rango
            saludable.
          </p>
        }
        <app-weight-chart
          [entries]="entries()"
          [stages]="stages()"
          [targetKg]="activeTargetKg()"
          [range]="range()"
        />
        @if (canEditGoal()) {
          <button type="button" class="quiet" (click)="isEditingGoal.set(true)">
            {{ status() ? 'Cambiar objetivo' : 'Definir un peso objetivo' }}
          </button>
        }
      </section>
      @if (isEditingGoal()) {
        <app-goal-form
          [currentKg]="entries()[0].weightKg"
          [range]="range()"
          [activeTargetKg]="activeTargetKg()"
          [proposedKg]="nextTargetKg()"
          (saved)="closeGoalForm()"
          (cancelled)="closeGoalForm()"
        />
      }
    } @else if (weights.isLoading()) {
      <p class="muted">Cargando…</p>
    } @else if (!loadError()) {
      <p class="muted">Con el primer peso guardado aparece el progreso.</p>
    }

    <form class="card inline" [formRoot]="entryForm">
      <div>
        <label>Fecha <input type="date" [formField]="entryForm.measuredOn" /></label>
        <app-field-error [field]="entryForm.measuredOn" />
      </div>
      <div>
        <label
          >Peso (kg)
          <input type="number" step="0.1" inputmode="decimal" [formField]="entryForm.weightKg"
        /></label>
        <app-field-error [field]="entryForm.weightKg" />
      </div>
      <button type="submit" [disabled]="entryForm().submitting()">Guardar peso</button>
    </form>

    @if (entries().length > 0) {
      <h2>Historial</h2>
      <table>
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Peso</th>
            <th><span class="visually-hidden">Acciones</span></th>
          </tr>
        </thead>
        <tbody>
          @for (entry of entries(); track entry.id) {
            <tr>
              <td>{{ formatDate(entry.measuredOn) }}</td>
              <td>{{ formatWeight(entry.weightKg) }} kg</td>
              <td>
                <button
                  type="button"
                  class="quiet"
                  [attr.aria-label]="'Borrar el peso del ' + formatDate(entry.measuredOn)"
                  (click)="remove(entry)"
                >
                  Borrar
                </button>
              </td>
            </tr>
          }
        </tbody>
      </table>
    }
  `,
  styles: `
    .headline {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0 12px;
      margin: 0 0 16px;
    }
    .headline strong {
      white-space: nowrap;
      font-size: 2rem;
    }
    .proposal {
      margin: 0 0 16px;
    }
  `,
})
export class WeightPage {
  private readonly repository = inject(WeightRepository);
  protected readonly weights = listResource(() => this.repository.list());
  protected readonly entries = this.weights.items;
  private readonly goalRepository = inject(WeightGoalRepository);
  private readonly profileRepository = inject(ProfileRepository);
  private readonly goals = listResource(() => this.goalRepository.list());
  private readonly profiles = listResource(async () => {
    const profile = await this.profileRepository.get();
    return profile ? [profile] : [];
  });
  protected readonly loadError = computed(
    () => this.weights.error() || this.goals.error() || this.profiles.error(),
  );
  protected readonly range = computed(() => {
    const [profile] = this.profiles.items();
    return profile ? healthyRange(profile) : null;
  });
  protected readonly needsHeight = computed(
    () => !this.range() && !this.profiles.isLoading() && !this.profiles.error(),
  );
  protected readonly stages = computed(() => achievedStages(this.goals.items(), this.entries()));
  protected readonly status = computed(() =>
    goalStatus(this.goals.items(), this.entries(), this.range()),
  );
  protected readonly activeTargetKg = computed(() => {
    const status = this.status();
    return status?.kind === 'active' ? status.targetKg : null;
  });
  protected readonly nextTargetKg = computed(() => {
    const status = this.status();
    return status?.kind === 'achieved' ? status.nextTargetKg : null;
  });
  protected readonly isEditingGoal = signal(false);
  private readonly isAccepting = signal(false);
  protected readonly isUpdatingGoal = computed(() => this.isAccepting() || this.goals.isLoading());
  protected readonly canEditGoal = computed(
    () =>
      !this.isEditingGoal() &&
      this.nextTargetKg() === null &&
      !this.goals.isLoading() &&
      !this.profiles.isLoading() &&
      !this.goals.error() &&
      !this.profiles.error(),
  );
  protected readonly error = signal('');
  protected readonly formatDate = formatLocalDate;
  protected readonly formatWeight = formatWeight;

  protected readonly entryForm = form(
    signal(emptyForm()),
    (path) => {
      pastOrToday(path.measuredOn);
      validWeight(path.weightKg);
    },
    { submission: { action: () => this.save() } },
  );

  protected readonly changeSinceStart = computed(() => {
    const entries = this.entries();
    if (entries.length < 2) return '';
    const first = entries[entries.length - 1];
    const change = entries[0].weightKg - first.weightKg;
    return `${formatWeightChange(change)} kg desde el ${formatLocalDate(first.measuredOn)}`;
  });

  constructor() {
    followToday(this.entryForm.measuredOn);
  }

  protected async accept(targetKg: number): Promise<void> {
    this.isAccepting.set(true);
    await this.run(async () => {
      const startKg = this.entries()[0].weightKg;
      await this.goalRepository.add({ startedOn: today(), startKg, targetKg });
      this.closeGoalForm();
    });
    this.isAccepting.set(false);
  }

  protected closeGoalForm(): void {
    this.isEditingGoal.set(false);
    this.goals.refresh();
  }

  private async save(): Promise<void> {
    const { measuredOn, weightKg } = this.entryForm().value();
    await this.run(async () => {
      await this.repository.save({ measuredOn, weightKg: weightKg! });
      this.entryForm().reset(emptyForm());
    });
  }

  protected async remove(entry: WeightEntry): Promise<void> {
    if (!confirm(`¿Borrar el peso del ${formatLocalDate(entry.measuredOn)}?`)) return;
    await this.run(() => this.repository.remove(entry.id));
  }

  private async run(action: () => Promise<void>): Promise<void> {
    this.error.set('');
    try {
      await action();
      this.weights.refresh();
    } catch (cause) {
      this.error.set(errorMessage(cause));
    }
  }
}
