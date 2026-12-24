import { Component, computed, effect, inject, signal } from '@angular/core';
import {
  form,
  FormField,
  FormRoot,
  max,
  maxLength,
  min,
  required,
  validate,
} from '@angular/forms/signals';
import { formatLocalDate, today } from '../../domain/local-date';
import {
  ACTIVITY_MAX_LENGTH,
  DURATION_LIMITS_MINUTES,
  Feeling,
  NOTE_MAX_LENGTH,
  TrainingSession,
} from '../../domain/models';
import { TrainingSessionRepository } from '../../domain/repositories';
import { pastOrToday } from '../../shared/date-rules';
import { errorMessage } from '../../shared/error-message';
import { followToday } from '../../shared/follow-today';
import { listResource } from '../../shared/list-resource';
import { FieldError } from '../../shared/field-error';

const FEELINGS: { value: Feeling; label: string }[] = [
  { value: 1, label: 'Agotador' },
  { value: 2, label: 'Duro' },
  { value: 3, label: 'Normal' },
  { value: 4, label: 'Bueno' },
  { value: 5, label: 'Excelente' },
];
const DEFAULT_ACTIVITY = 'Boxeo';
const OTHER_ACTIVITY = 'other';
const COMMON_ACTIVITIES = [DEFAULT_ACTIVITY, 'Gimnasio', 'Correr', 'Caminar', 'Bicicleta', 'Yoga'];
const emptyForm = (activity = '') => ({
  trainedOn: today(),
  activity,
  otherActivity: '',
  durationMinutes: 60 as number | null,
  feeling: '4',
  note: '',
});

@Component({
  selector: 'app-training-page',
  imports: [FieldError, FormField, FormRoot],
  template: `
    <h1>Entrenamientos</h1>
    @if (error() || loadError(); as message) {
      <p class="error" role="alert">{{ message }}</p>
    }
    <form class="card" [formRoot]="sessionForm">
      <div class="inline">
        <div>
          <label
            >Actividad
            <select data-testid="activity" [formField]="sessionForm.activity">
              @for (activity of activities(); track activity) {
                <option [value]="activity">{{ activity }}</option>
              }
              <option [value]="otherActivity">Otra</option>
            </select>
          </label>
        </div>
        @if (isOtherActivity()) {
          <div>
            <label
              >Nombre de la actividad <input type="text" [formField]="sessionForm.otherActivity"
            /></label>
            <app-field-error [field]="sessionForm.otherActivity" />
          </div>
        }
        <div>
          <label>Fecha <input type="date" [formField]="sessionForm.trainedOn" /></label>
          <app-field-error [field]="sessionForm.trainedOn" />
        </div>
        <div>
          <label
            >Minutos
            <input
              type="number"
              step="1"
              inputmode="numeric"
              [formField]="sessionForm.durationMinutes"
          /></label>
          <app-field-error [field]="sessionForm.durationMinutes" />
        </div>
        <label
          >El entrenamiento fue
          <select data-testid="feeling" [formField]="sessionForm.feeling">
            @for (feeling of feelings; track feeling.value) {
              <option [value]="feeling.value">{{ feeling.label }}</option>
            }
          </select>
        </label>
      </div>
      <label>Nota <textarea rows="2" [formField]="sessionForm.note"></textarea></label>
      <app-field-error [field]="sessionForm.note" />
      <button type="submit" [disabled]="sessionForm().submitting()">Guardar entrenamiento</button>
    </form>

    @if (sessions().length > 0) {
      <h2>{{ monthSummary() }}</h2>
      <ul>
        @for (session of sessions(); track session.id) {
          <li class="card">
            <div>
              <strong>{{ session.activity }}</strong>
              <span class="muted">
                {{ formatDate(session.trainedOn) }} · {{ session.durationMinutes }} min ·
                {{ feelingLabel(session.feeling) }}</span
              >
              @if (session.note) {
                <p>{{ session.note }}</p>
              }
            </div>
            <button
              type="button"
              class="quiet"
              [attr.aria-label]="'Borrar ' + describe(session)"
              (click)="remove(session)"
            >
              Borrar
            </button>
          </li>
        }
      </ul>
    } @else if (log.isLoading()) {
      <p class="muted">Cargando…</p>
    } @else if (!loadError()) {
      <p class="muted">Los entrenamientos guardados aparecen en este lugar.</p>
    }
  `,
  styles: `
    ul {
      padding: 0;
      list-style: none;
    }
    li.card {
      display: flex;
      justify-content: space-between;
      align-items: start;
      gap: 12px;
      margin-block: 8px;
    }
    p {
      margin: 4px 0 0;
      overflow-wrap: anywhere;
    }
  `,
})
export class TrainingPage {
  private readonly repository = inject(TrainingSessionRepository);
  protected readonly log = listResource(() => this.repository.list());
  protected readonly sessions = this.log.items;
  protected readonly loadError = this.log.error;
  protected readonly error = signal('');
  protected readonly feelings = FEELINGS;
  protected readonly formatDate = formatLocalDate;

  protected readonly sessionForm = form(
    signal(emptyForm()),
    (path) => {
      const { min: shortest, max: longest } = DURATION_LIMITS_MINUTES;
      pastOrToday(path.trainedOn);
      validate(path.otherActivity, ({ value, valueOf }) =>
        valueOf(path.activity) === OTHER_ACTIVITY && !value().trim()
          ? { kind: 'required', message: 'Falta la actividad' }
          : undefined,
      );
      maxLength(path.otherActivity, ACTIVITY_MAX_LENGTH, {
        message: `No puede superar los ${ACTIVITY_MAX_LENGTH} caracteres`,
      });
      required(path.durationMinutes, { message: 'Faltan los minutos' });
      min(path.durationMinutes, shortest, { message: `No puede ser menor que ${shortest} minuto` });
      max(path.durationMinutes, longest, { message: `No puede ser mayor que ${longest} minutos` });
      maxLength(path.note, NOTE_MAX_LENGTH, {
        message: `No puede superar los ${NOTE_MAX_LENGTH} caracteres`,
      });
    },
    { submission: { action: () => this.save() } },
  );

  protected readonly monthSummary = computed(() => {
    const month = today().slice(0, 7);
    const current = this.sessions().filter(({ trainedOn }) => trainedOn.startsWith(month));
    const minutes = current.reduce((total, { durationMinutes }) => total + durationMinutes, 0);
    return `Este mes: ${current.length} ${current.length === 1 ? 'entrenamiento' : 'entrenamientos'}, ${minutes} min`;
  });

  protected readonly otherActivity = OTHER_ACTIVITY;
  protected readonly isOtherActivity = computed(
    () => this.sessionForm.activity().value() === OTHER_ACTIVITY,
  );
  protected readonly activities = computed(() => {
    const selected = this.sessionForm.activity().value();
    const used = this.sessions().map(({ activity }) => activity);
    return [...new Set([...used, ...COMMON_ACTIVITIES, selected])].filter(
      (activity) => activity && activity !== OTHER_ACTIVITY,
    );
  });

  constructor() {
    followToday(this.sessionForm.trainedOn);
    effect(() => {
      if (this.log.isLoading()) return;
      const { value, dirty } = this.sessionForm.activity();
      if (!dirty() && !value()) value.set(this.sessions()[0]?.activity ?? DEFAULT_ACTIVITY);
    });
  }

  protected describe({ activity, trainedOn }: TrainingSession): string {
    return `${activity} del ${formatLocalDate(trainedOn)}`;
  }

  protected feelingLabel(feeling: Feeling): string {
    return FEELINGS[feeling - 1].label;
  }

  private async save(): Promise<void> {
    const { trainedOn, durationMinutes, feeling, note, ...typed } = this.sessionForm().value();
    const activity = this.isOtherActivity() ? typed.otherActivity.trim() : typed.activity;
    await this.run(async () => {
      await this.repository.add({
        trainedOn,
        activity,
        durationMinutes: Math.round(durationMinutes!),
        feeling: Number(feeling) as Feeling,
        note: note.trim(),
      });
      this.sessionForm().reset(emptyForm(activity));
    });
  }

  protected async remove(session: TrainingSession): Promise<void> {
    if (!confirm(`¿Borrar ${this.describe(session)}?`)) return;
    await this.run(() => this.repository.remove(session.id));
  }

  private async run(action: () => Promise<void>): Promise<void> {
    this.error.set('');
    try {
      await action();
      this.log.refresh();
    } catch (cause) {
      this.error.set(errorMessage(cause));
    }
  }
}
