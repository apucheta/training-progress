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
import { formatLocalDate, formatMonth, formatShortDate, today } from '../../domain/local-date';
import {
  ACTIVITY_MAX_LENGTH,
  DURATION_LIMITS_MINUTES,
  Feeling,
  NOTE_MAX_LENGTH,
  TrainingSession,
} from '../../domain/models';
import { TrainingSessionRepository } from '../../domain/repositories';
import { sessionsByMonth, TrainingMonth } from '../../domain/training-log';
import { pastOrToday } from '../../shared/date-rules';
import { errorMessage } from '../../shared/error-message';
import { focusAfterRender, focusFirstError } from '../../shared/focus';
import { followToday } from '../../shared/follow-today';
import { listResource } from '../../shared/list-resource';
import { LoadError } from '../../shared/load-error';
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
  feeling: '',
  note: '',
});

@Component({
  selector: 'app-training-page',
  imports: [FieldError, FormField, FormRoot, LoadError],
  template: `
    <h1>Entrenamientos</h1>
    @if (error(); as message) {
      <p class="error" role="alert">{{ message }}</p>
    }
    <form
      class="block"
      [attr.aria-label]="editing() ? null : 'Registrar entrenamiento'"
      [attr.aria-labelledby]="editing() ? 'edit-title' : null"
      [formRoot]="sessionForm"
      (input)="savedMessage.set('')"
    >
      @if (editing()) {
        <h2 id="edit-title" tabindex="-1">Editar entrenamiento</h2>
      }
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
      </div>
      <fieldset>
        <legend>El entrenamiento fue</legend>
        <div class="chips">
          @for (feeling of feelings; track feeling.value) {
            <label>
              <input
                type="radio"
                [value]="feeling.value.toString()"
                [formField]="sessionForm.feeling"
              />
              {{ feeling.label }}
            </label>
          }
        </div>
        <app-field-error [field]="sessionForm.feeling" />
      </fieldset>
      <label>Nota <textarea rows="2" [formField]="sessionForm.note"></textarea></label>
      <app-field-error [field]="sessionForm.note" />
      <div class="actions">
        <button type="submit" [disabled]="sessionForm().submitting()">{{ submitLabel() }}</button>
        @if (editing()) {
          <button
            type="button"
            class="quiet"
            [disabled]="sessionForm().submitting()"
            (click)="cancelEdition()"
          >
            Cancelar
          </button>
        }
      </div>
      <p class="saved" role="status">{{ savedMessage() }}</p>
    </form>

    @if (loadError(); as message) {
      <app-load-error [message]="message" (retry)="log.refresh()" />
    }
    @for (group of months(); track group.month) {
      <section class="month">
        <h2>{{ formatMonth(group.month) }}</h2>
        <p class="muted total">{{ describeTotal(group) }}</p>
        <ul>
          @for (session of group.sessions; track session.id) {
            <li>
              <div>
                <strong>{{ session.activity }}</strong>
                <span class="muted details">
                  {{ formatDate(session.trainedOn) }} · {{ session.durationMinutes }} min ·
                  {{ feelingLabel(session.feeling) }}</span
                >
                @if (session.note) {
                  <p>{{ session.note }}</p>
                }
              </div>
              <div class="row-actions">
                <button
                  type="button"
                  class="quiet"
                  [attr.data-edit]="session.id"
                  [attr.aria-label]="'Editar ' + describe(session)"
                  [disabled]="isBusy()"
                  (click)="edit(session)"
                >
                  Editar
                </button>
                <button
                  type="button"
                  class="quiet"
                  [attr.aria-label]="'Borrar ' + describe(session)"
                  [disabled]="isBusy()"
                  (click)="remove(session)"
                >
                  {{ removingId() === session.id ? 'Borrando…' : 'Borrar' }}
                </button>
              </div>
            </li>
          }
        </ul>
      </section>
    } @empty {
      @if (log.isLoading()) {
        <p class="muted">Cargando…</p>
      } @else if (!loadError()) {
        <section class="block">
          <h2>Todavía no hay entrenamientos</h2>
          <p>
            Después de cada clase alcanza con anotar la actividad, los minutos y cómo fue. Cada mes
            muestra su total.
          </p>
        </section>
      }
    }
  `,
  styles: `
    fieldset {
      min-width: 0;
      margin: 0;
      padding: 0;
      border: 0;
    }
    legend {
      padding: 0;
      margin-bottom: 4px;
      font-size: 0.875rem;
      color: var(--text-muted);
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .chips label {
      position: relative;
      align-content: center;
      min-height: 44px;
      padding: 8px 14px;
      font-size: 1rem;
      color: var(--text);
      border: 1px solid var(--control-line);
      border-radius: 8px;
      cursor: pointer;
    }
    .chips label:has(:checked) {
      font-weight: 600;
      border-color: var(--accent);
      box-shadow: inset 0 0 0 1px var(--accent);
    }
    .chips label:has([aria-invalid='true']) {
      border-color: var(--danger);
    }
    .chips label:has(:focus-visible) {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }
    .chips input {
      position: absolute;
      inset: 0;
      margin: 0;
      opacity: 0;
      cursor: pointer;
    }
    .block h2 {
      margin-top: 0;
    }
    .total {
      margin: 0;
    }
    .details {
      display: block;
      font-size: 0.9375rem;
    }
    .row-actions {
      display: flex;
      gap: 16px;
    }
    ul {
      margin: 8px 0 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      justify-content: space-between;
      align-items: start;
      gap: 12px;
      padding-block: 10px;
      border-top: 1px solid var(--line);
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
  protected readonly formatDate = formatShortDate;
  protected readonly formatMonth = formatMonth;
  protected readonly editing = signal<TrainingSession | null>(null);
  protected readonly removingId = signal('');
  protected readonly isBusy = computed(
    () => this.editing() !== null || this.removingId() !== '' || this.sessionForm().submitting(),
  );
  protected readonly savedMessage = signal('');
  private readonly focus = focusAfterRender();
  private draft = emptyForm();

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
      required(path.feeling, { message: 'Falta elegir cómo fue' });
      maxLength(path.note, NOTE_MAX_LENGTH, {
        message: `No puede superar los ${NOTE_MAX_LENGTH} caracteres`,
      });
    },
    { submission: { action: () => this.save(), onInvalid: focusFirstError } },
  );

  protected readonly months = computed(() => sessionsByMonth(this.sessions()));
  protected readonly submitLabel = computed(() => {
    if (this.sessionForm().submitting()) return 'Guardando…';
    return this.editing() ? 'Guardar cambios' : 'Guardar entrenamiento';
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
    followToday(this.sessionForm.trainedOn, () => !this.editing());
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

  protected describeTotal({ sessions, minutes }: TrainingMonth): string {
    return `${sessions.length} ${sessions.length === 1 ? 'entrenamiento' : 'entrenamientos'}, ${minutes} min`;
  }

  protected edit(session: TrainingSession): void {
    const { trainedOn, activity, durationMinutes, feeling, note } = session;
    this.savedMessage.set('');
    this.draft = this.sessionForm().value();
    this.editing.set(session);
    this.sessionForm().reset({
      trainedOn,
      activity,
      otherActivity: '',
      durationMinutes,
      feeling: String(feeling),
      note,
    });
    this.focus('#edit-title');
  }

  protected cancelEdition(): void {
    this.focus(`[data-edit="${this.editing()!.id}"]`);
    this.sessionForm().reset(this.draft);
    this.editing.set(null);
  }

  private async save(): Promise<void> {
    const { trainedOn, durationMinutes, feeling, note, ...typed } = this.sessionForm().value();
    const activity = this.isOtherActivity() ? typed.otherActivity.trim() : typed.activity;
    const session = {
      trainedOn,
      activity,
      durationMinutes: Math.round(durationMinutes!),
      feeling: Number(feeling) as Feeling,
      note: note.trim(),
    };
    await this.run(async () => {
      const editing = this.editing();
      if (editing) await this.repository.update(editing.id, session);
      else await this.repository.add(session);
      this.sessionForm().reset(editing ? this.draft : emptyForm(activity));
      this.savedMessage.set(`Guardado: ${activity}, ${formatLocalDate(trainedOn)}.`);
      this.editing.set(null);
      if (editing) this.focus('[type=submit]');
    });
  }

  protected async remove(session: TrainingSession): Promise<void> {
    if (!confirm(`¿Borrar ${this.describe(session)}?`)) return;
    this.savedMessage.set('');
    this.removingId.set(session.id);
    await this.run(() => this.repository.remove(session.id));
    this.removingId.set('');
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
