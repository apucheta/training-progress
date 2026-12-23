import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, max, maxLength, min, required } from '@angular/forms/signals';
import { formatLocalDate, today } from '../../domain/local-date';
import {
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
  { value: 1, label: 'Agotadora' },
  { value: 2, label: 'Dura' },
  { value: 3, label: 'Normal' },
  { value: 4, label: 'Buena' },
  { value: 5, label: 'Excelente' },
];
const emptyForm = () => ({
  trainedOn: today(),
  durationMinutes: 60 as number | null,
  feeling: '4',
  note: '',
});

@Component({
  selector: 'app-training-page',
  imports: [FieldError, FormField, FormRoot],
  template: `
    <h1>Clases</h1>
    @if (error() || loadError(); as message) {
      <p class="error" role="alert">{{ message }}</p>
    }
    <form class="card" [formRoot]="sessionForm">
      <div class="inline">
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
          >La clase fue
          <select [formField]="sessionForm.feeling">
            @for (feeling of feelings; track feeling.value) {
              <option [value]="feeling.value">{{ feeling.label }}</option>
            }
          </select>
        </label>
      </div>
      <label>Nota <textarea rows="2" [formField]="sessionForm.note"></textarea></label>
      <app-field-error [field]="sessionForm.note" />
      <button type="submit" [disabled]="sessionForm().submitting()">Guardar clase</button>
    </form>

    @if (sessions().length > 0) {
      <h2>{{ monthSummary() }}</h2>
      <ul>
        @for (session of sessions(); track session.id) {
          <li class="card">
            <div>
              <strong>{{ formatDate(session.trainedOn) }}</strong>
              <span class="muted">
                {{ session.durationMinutes }} min · {{ feelingLabel(session.feeling) }}</span
              >
              @if (session.note) {
                <p>{{ session.note }}</p>
              }
            </div>
            <button
              type="button"
              class="quiet"
              [attr.aria-label]="'Borrar la clase del ' + formatDate(session.trainedOn)"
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
      <p class="muted">Las clases guardadas aparecen en este lugar.</p>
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
    return `Este mes: ${current.length} ${current.length === 1 ? 'clase' : 'clases'}, ${minutes} min`;
  });

  constructor() {
    followToday(this.sessionForm.trainedOn);
  }

  protected feelingLabel(feeling: Feeling): string {
    return FEELINGS[feeling - 1].label;
  }

  private async save(): Promise<void> {
    const { trainedOn, durationMinutes, feeling, note } = this.sessionForm().value();
    await this.run(async () => {
      await this.repository.add({
        trainedOn,
        durationMinutes: Math.round(durationMinutes!),
        feeling: Number(feeling) as Feeling,
        note: note.trim(),
      });
      this.sessionForm().reset(emptyForm());
    });
  }

  protected async remove(session: TrainingSession): Promise<void> {
    if (!confirm(`¿Borrar la clase del ${formatLocalDate(session.trainedOn)}?`)) return;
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
