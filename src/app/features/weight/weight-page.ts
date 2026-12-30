import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { formatWeight, formatWeightChange } from '../../domain/format-weight';
import { formatLocalDate, today } from '../../domain/local-date';
import { WeightEntry } from '../../domain/models';
import {
  ProfileRepository,
  TrainingSessionRepository,
  WeightGoalRepository,
  WeightRepository,
} from '../../domain/repositories';
import { achievedStages, goalStatus, healthyRange } from '../../domain/weight-goal';
import { pastOrToday } from '../../shared/date-rules';
import { errorMessage } from '../../shared/error-message';
import { focusAfterRender, focusFirstError } from '../../shared/focus';
import { followToday } from '../../shared/follow-today';
import { GoalMessage } from '../../shared/goal-message';
import { listResource } from '../../shared/list-resource';
import { LoadError } from '../../shared/load-error';
import { FieldError } from '../../shared/field-error';
import { REPLACE_UNKNOWN, validWeight } from '../../shared/weight-rules';
import { GoalForm } from './goal-form';
import { TrainingCalendar } from './training-calendar';
import { WeightChartView } from './weight-chart';

const emptyForm = () => ({ measuredOn: today(), weightKg: null as number | null });

@Component({
  selector: 'app-weight-page',
  imports: [
    FieldError,
    FormField,
    FormRoot,
    GoalForm,
    GoalMessage,
    LoadError,
    RouterLink,
    TrainingCalendar,
    WeightChartView,
  ],
  template: `
    <h1 class="visually-hidden">Peso</h1>
    @if (error(); as message) {
      <p class="error" role="alert">{{ message }}</p>
    }
    <div class="top">
      @if (!trainings.error() || trainings.items().length > 0) {
        <app-training-calendar
          [sessions]="trainings.items()"
          [today]="currentDay()"
          [isLoading]="trainings.isLoading()"
        />
      }
      <section class="block">
        <form
          class="entry"
          aria-label="Registrar peso"
          [formRoot]="entryForm"
          (input)="savedMessage.set('')"
        >
          <div>
            <label
              >Peso (kg)
              <input type="number" step="0.1" inputmode="decimal" [formField]="entryForm.weightKg"
            /></label>
            <app-field-error [field]="entryForm.weightKg" />
          </div>
          <div>
            <label>Fecha <input type="date" [formField]="entryForm.measuredOn" /></label>
            <app-field-error [field]="entryForm.measuredOn" />
          </div>
          <button type="submit" [disabled]="entryForm().submitting()">
            {{ entryForm().submitting() ? 'Guardando…' : 'Guardar peso' }}
          </button>
        </form>
        <p class="muted" role="status">{{ replaceWarning() }}</p>
        <p class="saved" role="status">{{ savedMessage() }}</p>
      </section>
    </div>

    @if (loadError(); as message) {
      <app-load-error [message]="message" (retry)="reload()" />
    }
    @if (entries().length > 0) {
      <section class="block summary" tabindex="-1" aria-label="Progreso">
        <p class="headline">
          <strong>{{ formatWeight(entries()[0].weightKg) }} kg</strong>
          <span class="muted">{{ changeSinceStart() }}</span>
        </p>
        <div role="status">
          @if (status(); as status) {
            <app-goal-message [status]="status" />
          }
        </div>
        @if (nextTargetKg(); as nextKg) {
          <div class="actions proposal">
            <button type="button" [disabled]="isUpdatingGoal()" (click)="accept(nextKg)">
              Aceptar {{ formatWeight(nextKg) }} kg
            </button>
            <button
              type="button"
              class="secondary"
              data-opens-goal
              (click)="isEditingGoal.set(true)"
            >
              Elegir otro
            </button>
          </div>
        }
        @if (hasChart()) {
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
        }
        @if (canEditGoal()) {
          <button type="button" class="quiet" data-opens-goal (click)="isEditingGoal.set(true)">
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
          (cancelled)="cancelGoalForm()"
        />
      }
    } @else if (weights.isLoading()) {
      <p class="muted">Cargando…</p>
    }
    @if (!hasChart() && !weights.isLoading() && !weights.error()) {
      <section class="block steps">
        <h2>Para empezar</h2>
        <p>
          {{
            entries().length === 0
              ? 'Cargar el peso de hoy para empezar a ver el progreso.'
              : 'Con el segundo peso aparece el gráfico.'
          }}
        </p>
        <ul>
          @if (needsHeight()) {
            <li>
              <a routerLink="/settings">Cargar tu altura</a> para calcular tu rango saludable.
            </li>
          }
          <li><a routerLink="/check-ins">Sacar una foto</a> por mes para comparar los cambios.</li>
          <li><a routerLink="/training">Anotar los entrenamientos</a> para ver cada mes.</li>
        </ul>
      </section>
    }

    @if (entries().length > 0) {
      <h2 class="history">Historial</h2>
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
                  [disabled]="removingId() !== ''"
                  (click)="remove(entry)"
                >
                  {{ removingId() === entry.id ? 'Borrando…' : 'Borrar' }}
                </button>
              </td>
            </tr>
          }
        </tbody>
      </table>
    }
  `,
  styles: `
    .entry {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(156px, 1fr);
      gap: 10px 12px;
      align-items: start;
    }
    .entry button {
      grid-column: 1 / -1;
    }
    app-training-calendar {
      margin-bottom: 14px;
    }
    @media (min-width: 720px) {
      .top {
        display: grid;
        grid-template-columns: 1fr 1fr;
        align-items: start;
        gap: 40px;
        margin-bottom: 20px;
      }
      .top .block {
        padding-top: 0;
        border-top: 0;
      }
    }
    .history {
      margin-top: 0;
      padding-top: 20px;
      border-top: 1px solid var(--line);
    }
    .steps h2,
    .steps p {
      margin: 0 0 8px;
    }
    .steps ul {
      margin: 0;
      padding-left: 20px;
    }
    .steps li {
      padding-block: 6px;
    }
    .headline {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0 10px;
      margin: 0;
    }
    .headline strong {
      white-space: nowrap;
      font-size: 2.125rem;
      line-height: 1.25;
      letter-spacing: -0.02em;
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
  private readonly trainingRepository = inject(TrainingSessionRepository);
  protected readonly trainings = listResource(() => this.trainingRepository.list());
  protected readonly currentDay = signal(today());
  protected readonly loadError = computed(
    () =>
      this.weights.error() || this.goals.error() || this.profiles.error() || this.trainings.error(),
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
  protected readonly hasChart = computed(() => this.entries().length > 1);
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
  protected readonly savedMessage = signal('');
  protected readonly removingId = signal('');
  private readonly focus = focusAfterRender();
  protected readonly formatDate = formatLocalDate;
  protected readonly formatWeight = formatWeight;

  protected readonly entryForm = form(
    signal(emptyForm()),
    (path) => {
      pastOrToday(path.measuredOn);
      validWeight(path.weightKg);
    },
    { submission: { action: () => this.save(), onInvalid: focusFirstError } },
  );

  protected readonly replaceWarning = computed(() => {
    const { measuredOn, weightKg } = this.entryForm;
    if (weightKg().value() === null && !measuredOn().dirty()) return '';
    const stored = this.entries().find((entry) => entry.measuredOn === measuredOn().value());
    if (stored) {
      return `El ${formatLocalDate(stored.measuredOn)} ya tiene ${formatWeight(stored.weightKg)} kg. Al guardar se reemplaza.`;
    }
    const isUnknown = this.weights.isLoading() || this.weights.error() !== '';
    return isUnknown && weightKg().value() !== null ? REPLACE_UNKNOWN : '';
  });

  protected readonly changeSinceStart = computed(() => {
    const entries = this.entries();
    if (entries.length < 2) return '';
    const first = entries[entries.length - 1];
    const change = entries[0].weightKg - first.weightKg;
    return `${formatWeightChange(change)} kg desde el ${formatLocalDate(first.measuredOn)}`;
  });

  constructor() {
    followToday(this.entryForm.measuredOn);
    followToday(() => ({ value: this.currentDay, dirty: signal(false) }));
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
    this.weights.refresh();
    this.focus('.summary');
  }

  protected cancelGoalForm(): void {
    this.isEditingGoal.set(false);
    this.focus('[data-opens-goal]');
  }

  protected reload(): void {
    this.weights.refresh();
    this.goals.refresh();
    this.profiles.refresh();
    this.trainings.refresh();
  }

  private async save(): Promise<void> {
    const { measuredOn, weightKg } = this.entryForm().value();
    await this.run(async () => {
      await this.repository.save({ measuredOn, weightKg: weightKg! });
      this.entryForm().reset(emptyForm());
      this.savedMessage.set(
        `Guardado: ${formatWeight(weightKg!)} kg, ${formatLocalDate(measuredOn)}.`,
      );
    });
  }

  protected async remove(entry: WeightEntry): Promise<void> {
    if (!confirm(`¿Borrar el peso del ${formatLocalDate(entry.measuredOn)}?`)) return;
    this.savedMessage.set('');
    this.removingId.set(entry.id);
    await this.run(() => this.repository.remove(entry.id));
    this.removingId.set('');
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
